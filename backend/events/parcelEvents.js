const EventEmitter = require("events");

class ParcelEvents extends EventEmitter {}

// One shared instance, used by the whole app
module.exports = new ParcelEvents();