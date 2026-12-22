// All money in INR. Round each line once so displayed rows add up exactly.
export const rateKeys = [
  "transport", "bus", "flight", "hotel", "homestay", "resort", "hostel", "tent",
  "breakfast", "lunch", "dinner", "snacks", "activities", "permits",
  "outboundKm", "returnKm", "localKm", "fuelPrice", "carTolls", "bikeTolls",
  "carParking", "bikeParking", "transfers",
] as const;
export type Rates = Record<typeof rateKeys[number], number> & {
  // Only supplied by the server for a timetable with known overnight legs.
  trainNights?: number;
  localTransit?: number;
};
export type Pricing = Rates & { carMileage: number; bikeMileage: number; cars: number; bikes: number };

export function initialPricing(rates: Rates, travellers: number): Pricing {
  return { ...rates, cars: Math.ceil(travellers / 4), bikes: Math.ceil(travellers / 2), carMileage: 12, bikeMileage: 35 };
}

export function vehicleCost(p: Pricing, mode: "car" | "bike") {
  const car = mode === "car";
  const distance = p.outboundKm + p.returnKm + p.localKm;
  const count = car ? p.cars : p.bikes;
  const litres = distance * count / (car ? p.carMileage : p.bikeMileage);
  const fuel = Math.round(litres * p.fuelPrice);
  const tolls = Math.round((car ? p.carTolls : p.bikeTolls) * count);
  const parking = Math.round((car ? p.carParking : p.bikeParking) * count);
  const transfers = Math.round(p.transfers);
  return { distance, count, litres, fuel, tolls, parking, transfers, total: fuel + tolls + parking + transfers };
}

export function lodgingNights(p: Rates | undefined, days: number) {
  return Math.max(0, days - 1 - (p?.trainNights ?? 0));
}

export function priceTrip(p: Pricing, days: number, travellers: number) {
  const nights = lodgingNights(p, days);
  const rooms = Math.ceil(travellers / 2);
  const meals = {
    breakfast: Math.round(p.breakfast * days * travellers),
    lunch: Math.round(p.lunch * days * travellers),
    dinner: Math.round(p.dinner * days * travellers),
    snacks: Math.round(p.snacks * days * travellers),
  };
  const food = meals.breakfast + meals.lunch + meals.dinner + meals.snacks;
  const activities = Math.round(p.activities * travellers);
  const permits = Math.round(p.permits * travellers);
  const options = {
    bus: Math.round(p.bus * travellers), flight: Math.round(p.flight * travellers),
    car: vehicleCost(p, "car").total, bike: vehicleCost(p, "bike").total,
    hostel: Math.round(p.hostel * travellers * nights), tent: Math.round(p.tent * travellers * nights),
    homestay: Math.round(p.homestay * rooms * nights), resort: Math.round(p.resort * rooms * nights), friends: 0,
  };
  const stays = Math.round(p.hotel * rooms * nights);
  const transport = Math.round(p.transport * travellers);
  return { options, meals, costs: { stays, transport, food, activities, permits, other: food + activities + permits } };
}
