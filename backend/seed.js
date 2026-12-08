require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const Hub = require("./models/Hub");
const Customer = require("./models/Customer");

async function seed() {
  await mongoose.connect(process.env.MONGO_URI);

  await Hub.deleteMany({});
  await Hub.insertMany([
    { name: "Ahmedabad Central Hub", city: "Ahmedabad", pincode: "380001", isOperational: true },
    { name: "Vadodara Main Hub", city: "Vadodara", pincode: "390001", isOperational: true },
    { name: "Surat Hub", city: "Surat", pincode: "395003", isOperational: false },
  ]);

  await Customer.deleteOne({ email: "agent@swiftparcel.com" });
  await Customer.create({
    name: "Agent One",
    email: "agent@swiftparcel.com",
    password: await bcrypt.hash("agent123", 10),
    phone: "9000000000",
    role: "agent",
  });

  console.log("Seed done: 3 hubs and 1 agent created");
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error(err.message);
  process.exit(1);
});