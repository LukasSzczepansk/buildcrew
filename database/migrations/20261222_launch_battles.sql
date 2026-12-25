BEGIN;
ALTER TABLE bc_duels
 ADD COLUMN IF NOT EXISTS launch_a uuid REFERENCES showcase_entries(id) ON DELETE CASCADE,
 ADD COLUMN IF NOT EXISTS launch_b uuid REFERENCES showcase_entries(id) ON DELETE CASCADE,
 ADD COLUMN IF NOT EXISTS started_by uuid REFERENCES users(id) ON DELETE SET NULL;
CREATE UNIQUE INDEX IF NOT EXISTS bc_duels_pair ON bc_duels(launch_a,launch_b);
CREATE OR REPLACE VIEW bc15_launches AS
 SELECT e.id,e.creator_id,e.project_id,e.title,e.tagline,coalesce(nullif(e.slug,''),e.id::text) slug,
 coalesce(e.published_at,e.created_at) published,
 (select i.id from showcase_images i where i.entry_id=e.id order by i.sort_order,i.id limit 1) cover
 FROM showcase_entries e JOIN users u ON u.id=e.creator_id
 WHERE e.review_status='APPROVED' AND e.revision_of IS NULL AND NOT u.is_suspended
 AND coalesce(e.published_at,e.created_at)<=now();
CREATE OR REPLACE VIEW bc15_battles AS
 SELECT d.id,d.creator,d.rival,d.started_by,d.created,d.ends,d.launch_a,d.launch_b,
 a.title title_a,b.title title_b,a.slug slug_a,b.slug slug_b,
 a.cover cover_a,b.cover cover_b,a.tagline tagline_a,b.tagline tagline_b
 FROM bc_duels d JOIN bc15_launches a ON a.id=d.launch_a AND a.creator_id=d.creator
 JOIN bc15_launches b ON b.id=d.launch_b AND b.creator_id=d.rival
 WHERE a.project_id IS NULL OR b.project_id IS DISTINCT FROM a.project_id;
COMMIT;
