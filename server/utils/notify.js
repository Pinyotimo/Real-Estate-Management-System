const Notification = require("../models/Notification");

// Best-effort in-app notification. A failure here never breaks the request.
const notify = async (recipients, { title, message, type = "system", link = "" }) => {
  const ids = [...new Set((Array.isArray(recipients) ? recipients : [recipients]).filter(Boolean).map(String))];
  if (!ids.length) return;
  try {
    await Notification.insertMany(ids.map((recipient) => ({ recipient, title, message, type, link })));
  } catch (err) {
    console.error("Notification failed:", err.message);
  }
};

// The people responsible for a property: lister, landlord and agent.
const propertyManagers = (property) =>
  [property?.user, property?.landlord, property?.agent].filter(Boolean).map((v) => String(v._id || v));

module.exports = { notify, propertyManagers };
