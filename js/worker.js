// Gullarni alohida oqimda yasaydi, shunda animatsiya to'xtab qolmaydi.
import { flowers } from './flowers/index.js';

onmessage = ({ data: { id, keep } }) => {
  const { cloud, ...info } = flowers[id]();
  const arrays = cloud.pack(keep);
  postMessage({ id, info, arrays }, Object.values(arrays).map(a => a.buffer));
};
