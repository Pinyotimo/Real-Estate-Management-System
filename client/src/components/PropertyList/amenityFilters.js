import { Car, Cctv, Droplets, Dumbbell, Waves, Wifi, Zap, ArrowUpDown } from "lucide-react";

// Amenity filters offered in search. Listings name amenities in different ways
// ("Lift" or "Elevator", "Wi-Fi" or "WiFi"), so the API matches each key loosely.
export const AMENITY_FILTERS = [
  { key: "parking", label: "Parking", icon: Car },
  { key: "water", label: "Borehole or tank", icon: Droplets },
  { key: "generator", label: "Backup power", icon: Zap },
  { key: "security", label: "CCTV or guards", icon: Cctv },
  { key: "wifi", label: "Wi-Fi", icon: Wifi },
  { key: "gym", label: "Gym", icon: Dumbbell },
  { key: "pool", label: "Pool", icon: Waves },
  { key: "lift", label: "Lift", icon: ArrowUpDown },
];
