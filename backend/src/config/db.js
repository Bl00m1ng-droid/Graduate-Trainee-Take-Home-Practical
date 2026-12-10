import pg from "pg";
import dotenv from "dotenv";

dotenv.config();

const {POOL} = pg;

const pool = new POOL({
    connectionString:process.env.DATABASE_URL || "postgresql://wiremit:wiremit_dev_password@localhost:5432/wiremit_demo",
});

export default pool;