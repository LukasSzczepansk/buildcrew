import dotenv from "dotenv";
import pg from "pg";
dotenv.config({path:".env.local",quiet:true});
dotenv.config({quiet:true});
if(!process.env.DATABASE_URL)throw Error("Brak DATABASE_URL");
const db=new pg.Client({connectionString:process.env.DATABASE_URL});
try{
 await db.connect();
 await db.query("begin read only");
 await db.query("select pricing,platform,product_language,video_url,revision_of,published_at from showcase_entries limit 0");
 await db.query("select kind,entry_id,user_id,created_at from launch_signals limit 0");
 await db.query("select 1 from studio_items limit 0");
 const {rows:[r]}=await db.query(`select count(*) filter(where review_status='APPROVED') as published,
 count(*) filter(where review_status='PENDING') as pending,
 count(*) filter(where revision_of is not null and review_status='APPROVED') as invalid_revisions,
 count(*) filter(where revision_of is not null and not exists(select 1 from showcase_entries o where o.id=e.revision_of and o.creator_id=e.creator_id)) as orphaned_revisions
 from showcase_entries e`);
 console.table([r]);
 if(Number(r.invalid_revisions)||Number(r.orphaned_revisions))throw Error("Invalid revisions");
 console.log("BuildCrew 1.1 OK");
} catch(e){console.error("Kontrola nie powiodła się",e.code??"");process.exitCode=1}
finally{await db.end()}
