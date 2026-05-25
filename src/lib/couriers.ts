export const COURIERS = [
  { 
    id: 'bluedart', 
    name: 'Bluedart', 
    trackingUrl: 'https://www.bluedart.com/tracking?awb=' 
  },
  { 
    id: 'xpressbees', 
    name: 'XpressBees', 
    trackingUrl: 'https://www.xpressbees.com/track?awbNo=' 
  },
  { 
    id: 'delhivery', 
    name: 'Delhivery', 
    trackingUrl: 'https://www.delhivery.com/track/package/' 
  },
] as const;

export type CourierId = typeof COURIERS[number]['id'];

export const getCourierByName = (name: string) => {
  return COURIERS.find(c => c.name.toLowerCase() === name.toLowerCase());
};

export const getTrackingUrl = (courierName: string, trackingNumber: string) => {
  const courier = getCourierByName(courierName);
  if (!courier) return null;
  return `${courier.trackingUrl}${trackingNumber}`;
};
