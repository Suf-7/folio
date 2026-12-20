import os from "os";
import path from "path";

process.env.FOLIO_DB_PATH = path.join(os.tmpdir(), `folio-test-${process.pid}.db`);
process.env.SESSION_SECRET = "test-secret";
