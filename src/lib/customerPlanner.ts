import { getDistrictsByDivision, getUpazilas } from '../data/bangladeshLocations';
export type PlannerIssue = { step: 1 | 2 | 3; field: string; message: string };
export function getSiteIssue(location: { division: string; district: string; upazila: string; village: string }, type: string, roofArea: string): PlannerIssue | null {
  if (!getDistrictsByDivision(location.division).length) return { step: 1, field: 'planner-division', message: 'Choose your division.' };
  if (!getDistrictsByDivision(location.division).some(district => district.name === location.district)) return { step: 1, field: 'planner-district', message: 'Choose a district in your selected division.' };
  if (!getUpazilas(location.district).includes(location.upazila)) return { step: 1, field: 'planner-upazila', message: 'Choose an upazila or thana in your district.' };
  if (!location.village.trim()) return { step: 1, field: 'planner-address', message: 'Enter the area or address where your system will be installed.' };
  if (type !== 'wind' && (!Number.isFinite(Number(roofArea)) || Number(roofArea) < 50 || Number(roofArea) > 50000)) return { step: 1, field: 'planner-roof-area', message: 'Enter available roof space between 50 and 50,000 sq ft.' };
  return null;
}
export function getLoadIssue(items: { name?: string; quantity: number; dailyHours: number; ratedPowerW?: number }[]): PlannerIssue | null {
  if (!items.length) return { step: 2, field: 'planner-appliance', message: 'Add an appliance from the list or use Custom appliance to continue.' };
  for (const [index, item] of items.entries()) {
    if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 100) return { step: 2, field: `planner-quantity-${index}`, message: `Set a quantity from 1 to 100 for ${item.name || 'this appliance'}.` };
    if (!Number.isFinite(item.dailyHours) || item.dailyHours < 0.1 || item.dailyHours > 24) return { step: 2, field: `planner-hours-${index}`, message: `Set daily use between 0.1 and 24 hours for ${item.name || 'this appliance'}.` };
    if (!Number.isFinite(item.ratedPowerW) || Number(item.ratedPowerW) <= 0) return { step: 2, field: 'planner-appliance', message: `Remove ${item.name || 'this appliance'} and add it again with a valid power rating.` };
  }
  return null;
}
