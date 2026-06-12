import {
  Smartphone, Laptop, Headphones, Watch, Shirt, Footprints,
  Backpack, SprayCan, Coffee, Soup, Flame, Baby, Trophy, Gamepad2,
  BookOpen, Package, ShoppingBag, Tv, Camera, Heart, Sparkles,
} from "lucide-react";

const MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Smartphone, Laptop, Headphones, Watch, Shirt, Footprints,
  Backpack, SprayCan, Coffee, Soup, Flame, Baby, Trophy, Gamepad2,
  BookOpen, Package, ShoppingBag, Tv, Camera, Heart, Sparkles,
};

export const PRODUCT_ICONS = Object.keys(MAP);

export function ProductIcon({
  name, className = "w-16 h-16",
}: { name: string; className?: string }) {
  const Icon = MAP[name] || Package;
  return <Icon className={className} />;
}
