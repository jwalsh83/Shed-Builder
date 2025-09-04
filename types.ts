
export interface ShedConfig {
  width: number;
  depth: number;
  height: number;
  roofStyle: 'Gable' | 'Lean-to' | 'Gambrel' | 'Saltbox';
  siding: 'T1-11 Plywood' | 'Vinyl' | 'Wood Lap' | 'Metal';
  roofing: 'Asphalt Shingles' | 'Metal' | 'Cedar Shakes';
}

export interface Material {
  item: string;
  quantity: string;
  notes: string;
}

export interface FramingSchematics {
  summary: string;
  frontWall: string;
  backWall: string;
  leftWall: string;
  rightWall: string;
  floor: string;
  roof: string;
}

export interface ShedPlan {
  buildingSteps: string[];
  materialsList: Material[];
  framingSchematics: FramingSchematics;
}