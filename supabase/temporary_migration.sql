-- Refonte UI : interrupteur à trois états pour chaque fonctionnalité (Off / MJ seul / Tous).
-- Le booléen feature_<clé>_enabled reste la source du on/off ; cette colonne restreint un « on » au MJ.
ALTER TABLE admin_parameters ADD COLUMN IF NOT EXISTS feature_audience jsonb NOT NULL DEFAULT '{}'::jsonb;
