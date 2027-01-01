import { useThemeColors } from "@/lib/theme/ThemeColors";

// Zone colours are --zone-1 … --zone-6 in app/theme.css.
export const useZoneColors = (): string[] => useThemeColors().zones;
