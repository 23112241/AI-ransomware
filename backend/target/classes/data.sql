-- Seed Data for RansomGuard

INSERT INTO system_configs (config_key, config_value, description)
VALUES 
('ENTROPY_THRESHOLD', '7.20', 'Shannon entropy threshold above which files are flagged'),
('RATE_BURST_THRESHOLD', '25.0', 'Operations per second burst threshold'),
('AUTO_KILL_ENABLED', 'true', 'Automatically kill detected ransomware processes'),
('AUTO_ISOLATION_ENABLED', 'true', 'Automatically quarantine infected directory'),
('AUTO_RECOVERY_ENABLED', 'true', 'Automatically roll back encrypted files from snapshot')
ON CONFLICT (config_key) DO NOTHING;
