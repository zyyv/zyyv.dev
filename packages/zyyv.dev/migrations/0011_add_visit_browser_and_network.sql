ALTER TABLE site_visits ADD COLUMN latitude REAL;
ALTER TABLE site_visits ADD COLUMN longitude REAL;
ALTER TABLE site_visits ADD COLUMN as_organization TEXT;
ALTER TABLE site_visits ADD COLUMN asn INTEGER;
ALTER TABLE site_visits ADD COLUMN browser_engine TEXT;

CREATE VIEW site_browser_stats AS
SELECT browser, browser_engine, operating_system,
       COUNT(*) AS visits,
       COUNT(DISTINCT visitor_id) AS unique_visitors
FROM site_visits
WHERE browser_engine IS NOT NULL
GROUP BY browser, browser_engine, operating_system;
