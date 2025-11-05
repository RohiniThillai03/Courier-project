#!/usr/bin/env node
// CourierService.js — CommonJS version (no ES module setup needed)

const inquirer = require("inquirer");
const chalk = require("chalk");

// --- Offer logic ---
function getDiscount(code, weight, distance, cost) {
  switch ((code || "").toUpperCase()) {
    case "OFR001":
      if (weight >= 70 && weight <= 200 && distance <= 200)
        return cost * 0.10;
      break;
    case "OFR002":
      if (weight >= 100 && weight <= 250 && distance >= 50 && distance <= 150)
        return cost * 0.07;
      break;
    case "OFR003":
      if (weight >= 10 && weight <= 150 && distance >= 50 && distance <= 250)
        return cost * 0.05;
      break;
    default:
      return 0;
  }
  return 0;
}

// --- Cost formula ---
function calculateDeliveryCost(baseCost, weight, distance) {
  return baseCost + weight * 10 + distance * 5;
}

// --- Delivery scheduling logic ---
function scheduleDeliveries(packages, numVehicles, speed, maxWeight) {
  let currentTime = 0;
  let vehicles = new Array(numVehicles).fill(0);
  let pending = [...packages];
  const results = [];

  pending.sort((a, b) => b.weight - a.weight);

  while (pending.length > 0) {
    const nextAvailableTime = Math.min(...vehicles);
    const vehicleIndex = vehicles.indexOf(nextAvailableTime);
    currentTime = nextAvailableTime;

    let tripWeight = 0;
    let shipment = [];

    for (let i = 0; i < pending.length; i++) {
      if (tripWeight + pending[i].weight <= maxWeight) {
        shipment.push(pending[i]);
        tripWeight += pending[i].weight;
      }
    }

    pending = pending.filter((p) => !shipment.includes(p));
    const farthestDist = Math.max(...shipment.map((p) => p.distance));
    const tripTime = farthestDist / speed;
    const vehicleAvailableAfter = currentTime + 2 * tripTime;

    vehicles[vehicleIndex] = vehicleAvailableAfter;

    shipment.forEach((pkg) => {
      pkg.estimatedTime = currentTime + pkg.distance / speed;
      results.push(pkg);
    });
  }

  return results.sort((a, b) => a.id.localeCompare(b.id));
}

// --- Main Function ---
async function main() {
  console.clear();
  console.log(chalk.cyan.bold("\n🚚  Welcome to Kiki's Courier Service Calculator\n"));

  const { baseCost, numPackages } = await inquirer.prompt([
    {
      name: "baseCost",
      message: "Enter the base delivery cost:",
      type: "number",
      validate: (v) => (v > 0 ? true : "Please enter a valid number"),
    },
    {
      name: "numPackages",
      message: "Enter the number of packages:",
      type: "number",
      validate: (v) => (v > 0 ? true : "Please enter a valid number"),
    },
  ]);

  const packages = [];
  for (let i = 0; i < numPackages; i++) {
    console.log(chalk.yellowBright(`\n📦  Package ${i + 1}`));
    const { id, weight, distance, code } = await inquirer.prompt([
      {
        name: "id",
        message: "Enter package ID:",
        default: `PKG${i + 1}`,
      },
      {
        name: "weight",
        message: "Weight (in kg):",
        type: "number",
      },
      {
        name: "distance",
        message: "Distance (in km):",
        type: "number",
      },
      {
        name: "code",
        message: "Offer Code (if any):",
        default: "NA",
      },
    ]);

    const cost = calculateDeliveryCost(baseCost, weight, distance);
    const discount = getDiscount(code, weight, distance, cost);
    const total = cost - discount;
    packages.push({ id, weight, distance, code, cost, discount, total });
  }

  const { numVehicles, speed, maxWeight } = await inquirer.prompt([
    {
      name: "numVehicles",
      message: "Number of vehicles:",
      type: "number",
    },
    {
      name: "speed",
      message: "Vehicle max speed (km/hr):",
      type: "number",
    },
    {
      name: "maxWeight",
      message: "Max carriable weight per vehicle (kg):",
      type: "number",
    },
  ]);

  const finalPackages = scheduleDeliveries(packages, numVehicles, speed, maxWeight);

  console.log(chalk.greenBright("\n📦  Final Delivery Summary:\n"));
  console.table(
    finalPackages.map((p) => ({
      pkg_id: p.id,
      discount: p.discount.toFixed(0),
      total_cost: p.total.toFixed(0),
      estimated_time_hrs: p.estimatedTime.toFixed(2),
    }))
  );

  console.log(chalk.green.bold("\n✅  Delivery schedule optimized successfully!\n"));
}

main();
