-- DeltaShield PostgreSQL + PostGIS + Supabase RLS Schema
-- Run in Supabase SQL Editor to provision production persistence.

CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TYPE user_role AS ENUM ('farmer', 'contributor', 'verifier', 'admin', 'auditor');
CREATE TYPE risk_level AS ENUM ('high', 'moderate', 'low', 'unassessed');
CREATE TYPE claim_status AS ENUM ('Submitted', 'Under Review', 'Evidence Required', 'Verified', 'Rejected');

CREATE TABLE divisions (
  id TEXT PRIMARY KEY,
  name_en TEXT NOT NULL,
  name_bn TEXT NOT NULL
);

CREATE TABLE districts (
  id TEXT PRIMARY KEY,
  division_id TEXT NOT NULL REFERENCES divisions(id),
  name_en TEXT NOT NULL,
  name_bn TEXT NOT NULL,
  area_km2 NUMERIC NOT NULL,
  population_ref INTEGER NOT NULL,
  centroid GEOGRAPHY(POINT, 4326) NOT NULL,
  boundary GEOGRAPHY(MULTIPOLYGON, 4326)
);

CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  role user_role NOT NULL DEFAULT 'farmer',
  district_id TEXT REFERENCES districts(id),
  organization TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE flood_events (
  id TEXT PRIMARY KEY,
  name_en TEXT NOT NULL,
  name_bn TEXT NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  peak_date DATE NOT NULL,
  affected_district_ids TEXT[] NOT NULL,
  estimated_extent_km2 NUMERIC NOT NULL,
  satellite_sensor TEXT NOT NULL,
  source_reference TEXT NOT NULL,
  is_demo_data BOOLEAN NOT NULL DEFAULT FALSE,
  created_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE satellite_observations (
  id TEXT PRIMARY KEY,
  mission TEXT NOT NULL,
  product_type TEXT NOT NULL,
  acquisition_date DATE NOT NULL,
  polarization TEXT NOT NULL,
  orbit_direction TEXT NOT NULL,
  district_ids TEXT[] NOT NULL,
  scene_id TEXT NOT NULL,
  is_demo_data BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE flood_analyses (
  id TEXT PRIMARY KEY,
  district_id TEXT NOT NULL REFERENCES districts(id),
  event_id TEXT REFERENCES flood_events(id),
  pre_flood_start DATE NOT NULL,
  pre_flood_end DATE NOT NULL,
  post_flood_start DATE NOT NULL,
  post_flood_end DATE NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('queued', 'processing', 'completed', 'failed')),
  inundated_area_km2 NUMERIC,
  affected_percent NUMERIC,
  confidence_score NUMERIC,
  published BOOLEAN NOT NULL DEFAULT FALSE,
  is_demo_data BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE flood_extent_features (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  analysis_id TEXT NOT NULL REFERENCES flood_analyses(id) ON DELETE CASCADE,
  district_id TEXT NOT NULL REFERENCES districts(id),
  severity risk_level NOT NULL,
  geom GEOGRAPHY(POLYGON, 4326) NOT NULL
);

CREATE TABLE risk_assessments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  district_id TEXT NOT NULL REFERENCES districts(id),
  analysis_id TEXT REFERENCES flood_analyses(id),
  risk_classification risk_level NOT NULL DEFAULT 'unassessed',
  potentially_exposed_pop INTEGER,
  assessed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE farm_locations (
  id TEXT PRIMARY KEY,
  farmer_id UUID NOT NULL REFERENCES profiles(id),
  farmer_name TEXT NOT NULL,
  district_id TEXT NOT NULL REFERENCES districts(id),
  upazila TEXT NOT NULL,
  union_name TEXT NOT NULL,
  location GEOGRAPHY(POINT, 4326) NOT NULL,
  land_area_acres NUMERIC NOT NULL,
  crop_type TEXT NOT NULL,
  planting_period TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE farmer_claims (
  id TEXT PRIMARY KEY,
  farm_id TEXT NOT NULL REFERENCES farm_locations(id),
  farmer_id UUID NOT NULL REFERENCES profiles(id),
  district_id TEXT NOT NULL REFERENCES districts(id),
  reported_event_date DATE NOT NULL,
  description TEXT NOT NULL,
  status claim_status NOT NULL DEFAULT 'Submitted',
  decision_explanation TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE claim_evidence (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  claim_id TEXT NOT NULL REFERENCES farmer_claims(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_kb INTEGER NOT NULL,
  storage_path TEXT NOT NULL,
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE claim_reviews (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  claim_id TEXT NOT NULL REFERENCES farmer_claims(id) ON DELETE CASCADE,
  reviewer_id UUID NOT NULL REFERENCES profiles(id),
  from_status TEXT NOT NULL,
  to_status claim_status NOT NULL,
  note TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE relief_campaigns (
  id TEXT PRIMARY KEY,
  title_en TEXT NOT NULL,
  title_bn TEXT NOT NULL,
  objective_en TEXT NOT NULL,
  target_district_ids TEXT[] NOT NULL,
  resource_category TEXT NOT NULL,
  allocated_units INTEGER NOT NULL,
  unit_label TEXT NOT NULL,
  status TEXT NOT NULL,
  created_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE resource_distributions (
  id TEXT PRIMARY KEY,
  campaign_id TEXT NOT NULL REFERENCES relief_campaigns(id),
  location_district TEXT NOT NULL,
  location_upazila TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  responsible_id UUID NOT NULL REFERENCES profiles(id),
  verification_status TEXT NOT NULL DEFAULT 'Pending Audit',
  evidence_reference TEXT NOT NULL,
  verified_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  actor_id UUID REFERENCES profiles(id),
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  details TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE generated_reports (
  id TEXT PRIMARY KEY,
  report_type TEXT NOT NULL,
  title TEXT NOT NULL,
  geographic_area TEXT NOT NULL,
  observation_period TEXT NOT NULL,
  data_source TEXT NOT NULL,
  verification_status TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE farm_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE farmer_claims ENABLE ROW LEVEL SECURITY;
ALTER TABLE resource_distributions ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- Farmers read/write own farms and claims; verifiers/admins read all claims
CREATE POLICY "Users read own profile" ON profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Farmers manage own farms" ON farm_locations FOR ALL USING (auth.uid() = farmer_id);
CREATE POLICY "Farmers read own claims" ON farmer_claims FOR SELECT USING (
  auth.uid() = farmer_id OR
  EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role IN ('verifier', 'admin', 'auditor'))
);
CREATE POLICY "Public read verified relief" ON resource_distributions FOR SELECT USING (TRUE);
CREATE POLICY "Auditors and admins read audit logs" ON audit_logs FOR SELECT USING (
  EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role IN ('admin', 'auditor'))
);
