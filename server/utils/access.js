const Property = require("../models/Property");

const MANAGER_ROLES = ["landlord", "agent", "admin"];

// Mongo filter for the properties a user can manage.
const managedPropertyFilter = (user) => {
  if (!user) return { _id: null };
  if (user.role === "admin") return {};
  if (user.role === "landlord") return { $or: [{ user: user._id }, { landlord: user._id }] };
  if (user.role === "agent") return { $or: [{ user: user._id }, { agent: user._id }] };
  return { _id: null };
};

const managedPropertyIds = async (user) => {
  const props = await Property.find(managedPropertyFilter(user)).select("_id").lean();
  return props.map((p) => p._id);
};

const canManageProperty = (user, property) => {
  if (!user || !property) return false;
  if (user.role === "admin") return true;
  const id = String(user._id);
  const ref = (v) => (v && v._id ? String(v._id) : v ? String(v) : null);
  if (user.role === "landlord") return [ref(property.user), ref(property.landlord)].includes(id);
  if (user.role === "agent") return [ref(property.user), ref(property.agent)].includes(id);
  return false;
};

const userLabel = (user) => ({ by: user._id, byName: user.name, byRole: user.role });

module.exports = { MANAGER_ROLES, managedPropertyFilter, managedPropertyIds, canManageProperty, userLabel };
