export const qualityChoices = ['auto', 'economy', 'balanced', 'high'];
export const resolutionChoices = ['auto', '360', '480', '720', '1080'];

export function videoProfile({ quality='auto', resolution='auto', lowPower=false, receiverLowPower=false, group=false, screen=false } = {}) {
  const economical = lowPower || receiverLowPower;
  if (screen) return { frameRate:15, maxBitrate:economical ? 700000 : 1200000, height:null };
  const height = resolutionChoices.includes(resolution) && resolution !== 'auto' ? Number(resolution) : economical || group ? 360 : 720;
  const presets = {
    auto:{frameRate:group ? 15 : economical ? 20 : 30,maxBitrate:economical ? (group ? 300000 : 500000) : group ? 600000 : 1600000},
    economy:{frameRate:15,maxBitrate:250000},
    balanced:{frameRate:24,maxBitrate:900000},
    high:{frameRate:30,maxBitrate:2500000}
  };
  return { ...presets[qualityChoices.includes(quality) ? quality : 'auto'], height, width:Math.ceil(height*16/9) };
}
