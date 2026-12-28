const mongoose = require("mongoose");
const Complaint = require("../models/Complaint");
const TenantAssignment = require("../models/TenantAssignment");
const Property = require("../models/Property");
const { managedPropertyIds, canManageProperty, userLabel } = require("../utils/access");
const { notify, propertyManagers } = require("../utils/notify");

const CATEGORIES = ["plumbing", "electrical", "water", "security", "appliances", "structural", "pests", "cleaning", "general"];
const NEXT_STATUSES = {
  pending: ["acknowledged", "scheduled", "in_progress", "resolved"],
  acknowledged: ["scheduled", "in_progress", "resolved"],
  scheduled: ["in_progress", "resolved", "acknowledged"],
  in_progress: ["resolved", "scheduled"],
  resolved: ["in_progress", "closed"],
  closed: [],
};

const populate = (q) =>
  q
    .populate("property", "title estate county images user landlord agent")
    .populate("tenant", "name phone email")
    .populate("updates.by", "name role");

// @route POST /api/repairs   (tenant with a lease on the property)
const createRepair = async (req, res) => {
  try {
    const { propertyId, title, category, description, location, priority, accessNotes } = req.body;
    if (!mongoose.Types.ObjectId.isValid(propertyId)) {
      return res.status(400).json({ success: false, message: "Choose the unit that needs the repair." });
    }
    const lease = await TenantAssignment.findOne({
      tenant: req.user._id,
      property: propertyId,
      status: { $in: ["active", "notice_given", "pending_documents"] },
    });
    if (!lease) {
      return res.status(403).json({ success: false, message: "You can report repairs only for a unit you rent." });
    }
    if (!title || !description) {
      return res.status(400).json({ success: false, message: "Add a short title and describe the problem." });
    }
    const repair = await Complaint.create({
      tenant: req.user._id,
      property: propertyId,
      assignment: lease._id,
      title,
      description,
      location,
      accessNotes,
      category: CATEGORIES.includes(category) ? category : "general",
      priority: ["low", "normal", "urgent"].includes(priority) ? priority : "normal",
      updates: [{ status: "pending", note: "Request submitted", ...userLabel(req.user) }],
    });

    const property = await Property.findById(propertyId).lean();
    await notify(propertyManagers(property), {
      title: priority === "urgent" ? "Urgent repair reported" : "New repair request",
      message: `${req.user.name} reported "${title}" at ${property?.title || "a unit"}.`,
      type: "maintenance",
      link: "/manage/repairs",
    });

    res.status(201).json({ success: true, data: await populate(Complaint.findById(repair._id)) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @route GET /api/repairs/mine
const getMyRepairs = async (req, res) => {
  try {
    const repairs = await populate(Complaint.find({ tenant: req.user._id }).sort({ updatedAt: -1 }));
    res.json({ success: true, data: repairs });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @route GET /api/repairs/manage
const getManagedRepairs = async (req, res) => {
  try {
    const ids = await managedPropertyIds(req.user);
    const filter = { property: { $in: ids } };
    if (req.query.status && req.query.status !== "all") filter.status = req.query.status;
    const repairs = await populate(Complaint.find(filter).sort({ updatedAt: -1 }));
    res.json({ success: true, data: repairs });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const loadForUser = async (req) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) return { error: [404, "Repair not found."] };
  const repair = await Complaint.findById(req.params.id).populate("property");
  if (!repair) return { error: [404, "Repair not found."] };
  const isTenant = String(repair.tenant) === String(req.user._id);
  const isManager = canManageProperty(req.user, repair.property);
  if (!isTenant && !isManager) return { error: [403, "You don't have access to this repair."] };
  return { repair, isTenant, isManager };
};

// @route PUT /api/repairs/:id   (manager) move progress forward, schedule, assign
const updateRepair = async (req, res) => {
  try {
    const { repair, isManager, error } = await loadForUser(req);
    if (error) return res.status(error[0]).json({ success: false, message: error[1] });
    if (!isManager) return res.status(403).json({ success: false, message: "Only the landlord or agent can update progress." });

    const { status, note, assignedTo, scheduledFor, cost } = req.body;
    const changes = [];
    if (status && status !== repair.status) {
      if (!NEXT_STATUSES[repair.status]?.includes(status)) {
        return res.status(400).json({ success: false, message: `Can't move from ${repair.status} to ${status}.` });
      }
      repair.status = status;
      if (status === "resolved") repair.resolvedAt = new Date();
      changes.push(status);
    }
    if (assignedTo !== undefined) repair.assignedTo = assignedTo;
    if (scheduledFor !== undefined) repair.scheduledFor = scheduledFor ? new Date(scheduledFor) : undefined;
    if (cost !== undefined) repair.cost = Math.max(0, Number(cost) || 0);

    if (changes.length || note) {
      repair.updates.push({ status: repair.status, note: note || undefined, ...userLabel(req.user) });
    }
    await repair.save();

    await notify(repair.tenant, {
      title: "Repair update",
      message: `"${repair.title}" is now ${repair.status.replace("_", " ")}.${note ? ` ${note}` : ""}`,
      type: "maintenance",
      link: "/tenant-dashboard?tab=repairs",
    });

    res.json({ success: true, data: await populate(Complaint.findById(repair._id)) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @route POST /api/repairs/:id/comments   (tenant or manager)
const commentOnRepair = async (req, res) => {
  try {
    const { repair, isTenant, error } = await loadForUser(req);
    if (error) return res.status(error[0]).json({ success: false, message: error[1] });
    const note = String(req.body.note || "").trim();
    if (!note) return res.status(400).json({ success: false, message: "Write a message first." });
    repair.updates.push({ status: repair.status, note, ...userLabel(req.user) });
    await repair.save();
    await notify(isTenant ? propertyManagers(repair.property) : repair.tenant, {
      title: "New message on a repair",
      message: `${req.user.name}: ${note.slice(0, 120)}`,
      type: "maintenance",
      link: isTenant ? "/manage/repairs" : "/tenant-dashboard?tab=repairs",
    });
    res.json({ success: true, data: await populate(Complaint.findById(repair._id)) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @route PUT /api/repairs/:id/confirm   (tenant) confirm fixed or reopen
const tenantConfirm = async (req, res) => {
  try {
    const { repair, isTenant, error } = await loadForUser(req);
    if (error) return res.status(error[0]).json({ success: false, message: error[1] });
    if (!isTenant) return res.status(403).json({ success: false, message: "Only the tenant can confirm the fix." });
    if (repair.status !== "resolved") {
      return res.status(400).json({ success: false, message: "You can confirm once the repair is marked resolved." });
    }
    const { fixed, rating, note } = req.body;
    repair.status = fixed ? "closed" : "in_progress";
    if (fixed && rating) repair.tenantRating = Math.min(5, Math.max(1, Number(rating)));
    repair.updates.push({
      status: repair.status,
      note: note || (fixed ? "Tenant confirmed the fix" : "Tenant says it's not fixed yet"),
      ...userLabel(req.user),
    });
    await repair.save();
    await notify(propertyManagers(repair.property), {
      title: fixed ? "Repair closed by tenant" : "Repair reopened",
      message: `"${repair.title}" at ${repair.property.title}: ${fixed ? "confirmed fixed" : "not fixed yet"}.`,
      type: "maintenance",
      link: "/manage/repairs",
    });
    res.json({ success: true, data: await populate(Complaint.findById(repair._id)) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { createRepair, getMyRepairs, getManagedRepairs, updateRepair, commentOnRepair, tenantConfirm, CATEGORIES };
