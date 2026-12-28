// One-off demo seed for hosts where you can't run `npm run seed` yourself (e.g. Render).
//
// Set SEED_DEMO=true and restart: the API loads the demo data once, using its own
// database connection. A marker document in the `oasis_meta` collection stops it
// seeding again on later restarts, even if SEED_DEMO is left on. Turn SEED_DEMO off
// afterwards anyway. To seed again later, delete that marker or run `npm run seed -- --yes`.
//
// WARNING: seeding deletes all users, listings, leases, payments and repairs first.
const mongoose = require("mongoose");

const MARKER_ID = "demo-seed";

const seedOnStart = async () => {
  if (String(process.env.SEED_DEMO || "").toLowerCase() !== "true") return;

  const meta = mongoose.connection.db.collection("oasis_meta");
  try {
    // Claim the seed atomically, so two instances starting together can't both run it.
    await meta.insertOne({ _id: MARKER_ID, status: "running", startedAt: new Date() });
  } catch (err) {
    if (err.code === 11000) {
      const marker = await meta.findOne({ _id: MARKER_ID });
      console.log(
        `[seed] SEED_DEMO is on, but the demo data was already loaded (${marker?.status} at ${
          (marker?.finishedAt || marker?.startedAt)?.toISOString?.() || "unknown time"
        }). Skipping. You can turn SEED_DEMO off.`
      );
      return;
    }
    throw err;
  }

  console.log("[seed] SEED_DEMO=true: loading demo data. This deletes existing users, listings, leases and payments.");
  try {
    const { seedDemoData } = require("../seed");
    await seedDemoData();
    await meta.updateOne({ _id: MARKER_ID }, { $set: { status: "done", finishedAt: new Date() } });
    console.log("[seed] Demo data loaded. Turn SEED_DEMO off; it won't run again while the marker exists.");
  } catch (err) {
    // Release the claim so the next restart can try again.
    await meta.deleteOne({ _id: MARKER_ID }).catch(() => {});
    console.error("[seed] Demo seed failed:", err.message);
  }
};

module.exports = seedOnStart;
