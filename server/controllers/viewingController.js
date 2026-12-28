const mongoose = require("mongoose");
const ViewingRequest = require("../models/ViewingRequest");
const Property = require("../models/Property");
const { managedPropertyIds, canManageProperty } = require("../utils/access");
const { notify, propertyManagers } = require("../utils/notify");

const populate = (q) =>
  q.populate("property", "title estate county images price listingType user landlord agent").populate("requester", "name phone email");

// @route POST /api/viewings
const requestViewing = async (req, res) => {
  try {
    const { propertyId, preferredDate, timeSlot, message, phone, name } = req.body;
    if (!mongoose.Types.ObjectId.isValid(propertyId)) {
      return res.status(400).json({ success: false, message: "Property not found." });
    }
    const property = await Property.findById(propertyId);
    if (!property) return res.status(404).json({ success: false, message: "Property not found." });
    if (property.status === "occupied" || property.status === "unavailable") {
      return res.status(400).json({ success: false, message: "This home isn't open for viewings right now." });
    }
    const date = new Date(preferredDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (Number.isNaN(date.getTime()) || date < today) {
      return res.status(400).json({ success: false, message: "Pick a viewing date from today onwards." });
    }
    const open = await ViewingRequest.exists({
      property: propertyId,
      requester: req.user._id,
      status: { $in: ["requested", "confirmed", "rescheduled"] },
    });
    if (open) {
      return res.status(409).json({ success: false, message: "You already have a viewing request for this home." });
    }
    const viewing = await ViewingRequest.create({
      property: propertyId,
      requester: req.user._id,
      name: name || req.user.name,
      phone: phone || req.user.phone,
      preferredDate: date,
      timeSlot,
      message,
    });
    await notify(propertyManagers(property), {
      title: "New viewing request",
      message: `${viewing.name} would like to view ${property.title} on ${date.toDateString()} (${viewing.timeSlot}).`,
      type: "viewing",
      link: "/manage/viewings",
    });
    res.status(201).json({ success: true, data: await populate(ViewingRequest.findById(viewing._id)) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @route GET /api/viewings/mine
const getMyViewings = async (req, res) => {
  try {
    const data = await populate(ViewingRequest.find({ requester: req.user._id }).sort({ preferredDate: -1 }));
    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @route GET /api/viewings/manage
const getManagedViewings = async (req, res) => {
  try {
    const ids = await managedPropertyIds(req.user);
    const data = await populate(ViewingRequest.find({ property: { $in: ids } }).sort({ preferredDate: 1 }));
    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @route PUT /api/viewings/:id   manager: confirm / reschedule / decline / complete ; requester: cancel
const updateViewing = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ success: false, message: "Viewing not found." });
    }
    const viewing = await ViewingRequest.findById(req.params.id).populate("property");
    if (!viewing) return res.status(404).json({ success: false, message: "Viewing not found." });
    const isRequester = String(viewing.requester) === String(req.user._id);
    const isManager = canManageProperty(req.user, viewing.property);
    const { status, confirmedFor, managerNote } = req.body;

    if (status === "cancelled") {
      if (!isRequester) return res.status(403).json({ success: false, message: "Only the person who asked can cancel." });
    } else if (!isManager) {
      return res.status(403).json({ success: false, message: "Only the landlord or agent can do that." });
    } else if (!["confirmed", "rescheduled", "declined", "completed"].includes(status)) {
      return res.status(400).json({ success: false, message: "Unknown status." });
    }
    if (["cancelled", "declined", "completed"].includes(viewing.status)) {
      return res.status(400).json({ success: false, message: `This viewing is already ${viewing.status}.` });
    }

    viewing.status = status;
    if (confirmedFor) viewing.confirmedFor = new Date(confirmedFor);
    if (status === "confirmed" && !viewing.confirmedFor) viewing.confirmedFor = viewing.preferredDate;
    if (managerNote !== undefined) viewing.managerNote = managerNote;
    if (isManager) viewing.handledBy = req.user._id;
    await viewing.save();

    const when = viewing.confirmedFor ? new Date(viewing.confirmedFor).toDateString() : "";
    await notify(isRequester ? propertyManagers(viewing.property) : viewing.requester, {
      title: `Viewing ${status}`,
      message: `${viewing.property.title}${when ? ` on ${when}` : ""}.${managerNote ? ` ${managerNote}` : ""}`,
      type: "viewing",
      link: isRequester ? "/manage/viewings" : "/tenant-dashboard?tab=viewings",
    });
    res.json({ success: true, data: await populate(ViewingRequest.findById(viewing._id)) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { requestViewing, getMyViewings, getManagedViewings, updateViewing };
