export const returnLabels = {
  defect: 'Manufacturing defect',
  transit_damage: 'Damaged by the courier',
  wrong_item: 'Wrong, missing or not as described',
  refused: 'Refused at the door',
};

export const isReturned = order => Boolean(order?.returned?.at);

// A replacement is still a sale; a refunded or refused parcel is not.
export const isLostSale = order => isReturned(order) && order.returned.resolution !== 'replacement';
