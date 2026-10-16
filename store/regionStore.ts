import { create } from 'zustand';

// Описываем, какие данные храним (если используешь TypeScript)
interface RegionState {
  selectedRegion: string;
  setRegion: (region: string) => void;
}

// Создаем само хранилище
export const useRegionStore = create<RegionState>((set) => ({
  // По умолчанию оставляем Мангистаускую область, чтобы при входе не было пустоты
  selectedRegion: 'Мангистауская область', 
  
  // Функция для смены региона
  setRegion: (region) => set({ selectedRegion: region }),
}));