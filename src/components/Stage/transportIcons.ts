import React from 'react';

import BoatIcon from '../../../assets/boat.svg';
import CarIcon from '../../../assets/car.svg';
import BusIcon from '../../../assets/bus.svg';
import PlaneIcon from '../../../assets/plane.svg';
import TrainIcon from '../../../assets/train.svg';
import OtherIcon from '../../../assets/other.svg';

const iconMap: { [key: string]: React.FC<any> } = {
  boat: BoatIcon,
  car: CarIcon,
  bus: BusIcon,
  plane: PlaneIcon,
  train: TrainIcon,
  other: OtherIcon,
};

/** SVG icon of a transportation type ("Plane", "Bus", ...). */
export function getTransportIcon(type: string): React.FC<any> {
  return iconMap[type.toLowerCase()] || OtherIcon;
}
