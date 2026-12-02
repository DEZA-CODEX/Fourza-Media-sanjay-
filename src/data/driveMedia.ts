import type { SyntheticEvent } from 'react';

export function driveImageUrl(fileId: string, width = 1600): string {
  return `https://lh3.googleusercontent.com/d/${fileId}=w${width}`;
}

export function driveThumbnailUrl(fileId: string, width = 1600): string {
  return `https://drive.google.com/thumbnail?id=${fileId}&sz=w${width}`;
}

export function extractDriveFileId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const patterns = [
    /drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]{10,})/,
    /drive\.google\.com\/(?:open|uc|thumbnail)\?[^#]*[?&]id=([a-zA-Z0-9_-]{10,})/,
    /lh3\.googleusercontent\.com\/d\/([a-zA-Z0-9_-]{10,})/,
  ];
  for (const pattern of patterns) {
    const match = trimmed.match(pattern);
    if (match) return match[1];
  }
  return null;
}

export function normalizeImageInput(input: string, width = 1600): string {
  const trimmed = input.trim();
  if (!trimmed) return '';
  const driveId = extractDriveFileId(trimmed);
  if (driveId) return driveImageUrl(driveId, width);
  return trimmed;
}

export function toOptimizedImageUrl(src: string, maxWidth = 900): string {
  if (!src) return src;
  if (src.startsWith('https://lh3.googleusercontent.com/d/')) {
    const base = src.replace(/=w\d+(?:-[a-z0-9-]+)?$/i, '');
    return `${base}=w${maxWidth}-rw`;
  }
  if (src.includes('drive.google.com/thumbnail?')) {
    return src.includes('sz=w') ? src.replace(/sz=w\d+/, `sz=w${maxWidth}`) : `${src}&sz=w${maxWidth}`;
  }
  if (src.includes('images.unsplash.com/')) {
    return src.replace(/([?&])w=\d+/, `$1w=${maxWidth}`).replace(/([?&])q=\d+/, '$1q=80');
  }
  return src;
}

export function handleDriveImageError(event: SyntheticEvent<HTMLImageElement>): void {
  const img = event.currentTarget;
  if (img.dataset.driveFallbackApplied === 'true') return;
  const match = img.src.match(/^https:\/\/lh3\.googleusercontent\.com\/d\/([^=?]+)(?:=w(\d+)(?:-[a-z0-9-]+)?)?/i);
  if (!match) return;
  const [, fileId, width = '1600'] = match;
  img.dataset.driveFallbackApplied = 'true';
  img.src = driveThumbnailUrl(fileId, Number(width));
}

export type DriveMediaEntry = {
  id: string;
  alt: string;
};

export const driveCelebrityEvents: DriveMediaEntry[] = [
  { id: '1EegbU-l1iJIAt3I5HlavHQvOpbGvEBr9', alt: 'Celebrity event stage highlight by Fourza Media' },
  { id: '1HUX-5D99PSe7Kz5_B6468VBXtCTs5mQZ', alt: 'Live celebrity event performance moment' },
  { id: '1zzLuhAs_QyfXiYqKvjC6bBlNiG4cfNx-', alt: 'Stage spotlight capture at celebrity campus event' },
  { id: '1XnMUiM8PSoL2BfFR2HA7-WB2FLykGBSU', alt: 'Celebrity guest appearance covered by Fourza Media' },
  { id: '1XQ5QCkXliK8ZU5yEloCxbfmhQJhATGY8', alt: 'Celebrity event crowd and stage energy' },
  { id: '1C_hwAdYHi6iffTUB3MZC0XiG6RiXo6qR', alt: 'F-Series celebrity night highlight frame' },
  { id: '1FhnU7leUYM7WDtyKFyxOyZ0BrFWkJiAB', alt: 'Live celebrity event visual coverage' },
  { id: '14QF7TkkH0H9JiiZkpWDXmZeAbyxqOuhG', alt: 'Celebrity event backstage and stage story' },
  { id: '1bfMg9FeknLPewDoOAe3flH5GEDTXJxBm', alt: 'Concert and celebrity show lighting moment' },
  { id: '1IdtdpE_T4RIxjrA0NK71ximsesfM_tOB', alt: 'Celebrity appearance portrait on stage' },
  { id: '1l4leNTU3Wo_vFmCLQDfcX9TZHq_y9Qla', alt: 'Campus celebrity celebration crowd cheer' },
  { id: '1SEUmBh8Wjtao2d8X5xnUdQjqujA5p9fN', alt: 'Headline celebrity performance frame' },
  { id: '1FjDU5XHUcN6lPSNys0tmCNKK6FiXe5ZE', alt: 'Celebrity night cultural showcase' },
  { id: '1FYUDnxSHLuGaSefFr0dZY_7EhrjnFbHn', alt: 'Grand finale moment at celebrity event' },
  { id: '1Wtq4FHjH6-1_nVv8-LcHijZMmTiqyR5x', alt: 'Celebrity event memory captured by Fourza Media' },
];

export const driveCollegeEvents: DriveMediaEntry[] = [
  { id: '138I5RR_LjK93wZA3JdE8f8aAPR05UNBk', alt: 'College event celebration captured by Fourza Media' },
  { id: '1Ok_I2GDuIOyqfWbH4-BwJ4RBvi20zJU-', alt: 'Campus cultural stage performance highlight' },
  { id: '1b0VFE6TWERXOXoQie2N7tUXeEYFpSrvF', alt: 'Students celebrating at college cultural fest' },
  { id: '1J2INp2cDU-Wtzg5HeUtTmj7JTQeAFUH4', alt: 'Campus crowd and event energy in motion' },
  { id: '1kzrq_poxPce0lfzfrtxHQAhM9wC149Eu', alt: 'College day stage moment under lights' },
  { id: '1DTjkJGz5k07wMpUEOSGUBMkmFRVVc6cS', alt: 'Candid student celebration at campus fest' },
  { id: '1chyBCclhfbmdBQmYTkDtnSACOuBzY-vo', alt: 'College cultural showcase photography' },
  { id: '1IRviT2V2_Hv59P_ob1mG8jq9PCDI8B-o', alt: 'Rathinam campus event highlight frame' },
];

// Excludes DSC07144.ARW (Sony RAW file not suitable for direct browser <img> display).
export const driveCreativeModelShoots: DriveMediaEntry[] = [
  { id: '1ICqE4MpqTSxtvOOr3VjV95KCYdN2cWX9', alt: 'Editorial fashion portrait from creative model shoot' },
  { id: '1EnfsMwJmj3n-E1v2TogpA0uvmNHGSPeP', alt: 'Styled studio lighting portrait by Fourza Media' },
  { id: '11-bj73C2iWo3O4ueaVqxVHyCa77jyveA', alt: 'Creative fashion lookbook frame' },
  { id: '1T7tawj5irh7EoG-VOnByuVaT4110RdwY', alt: 'Lifestyle and fashion model photography' },
  { id: '1vT6yK4iNw1oXpPCRk6DI3ZDPlKURCQ0D', alt: 'Dramatic portrait from model shoot session' },
  { id: '16Pt-ZmpPTvI7ZIFeXX5q1r62GtG-ZEn5', alt: 'High-contrast creative model portrait' },
  { id: '1vnKLkX-gKgECpVzG7CNQ8zx7zhsWtv99', alt: 'Signature editorial frame from creative shoot' },
];

export const driveSchoolEvents: DriveMediaEntry[] = [
  { id: '1rkU0HNWzsByk_fq8uvOBkP47sMTkOheH', alt: 'School annual day stage performance' },
  { id: '1hajtouKrn2Tq9Mq35rA9a-pVmrLjEWw3', alt: 'Students performing at school cultural event' },
  { id: '1NCR5_0aA12hYqAReN0FG0dy654qVgpIy', alt: 'Joyful school event celebration captured live' },
  { id: '1qVbWURGSFFQxhgQyMCKnEuAGTNVkBU2M', alt: 'School event stage highlight by Fourza Media' },
  { id: '16JOLTgvVaUr0n7Twcj4YL9H4CHe6406P', alt: 'Student achievement moment at school function' },
  { id: '1CYLaDnRQInhICUmsYK0GSXI2RBI7WFQe', alt: 'School cultural dance and ensemble frame' },
  { id: '1t3lHWqDtrU2QwbJmbDB3PsyMhoZFkR3c', alt: 'Annual day program photography' },
  { id: '1tJ3dLSQsU9g0hOv-zqkhsPKwtDIkahzW', alt: 'Campus celebration moment with school students' },
  { id: '1UmnNRREgsq-b29lxxjg94tV3j_l-GbZz', alt: 'School sports and cultural day coverage' },
  { id: '1DUgytt6UJigztoYwLW3rLw2480yLaqtA', alt: 'Vibrant student performance on school stage' },
  { id: '1gtpaFJc9_Xh-0gnZUxZ0Dpv7F9h6Bw2c', alt: 'School event ceremony and audience highlight' },
  { id: '1HBk7MnKsCl6_qMZtU7RKiCV7HZHt4XhT', alt: 'Memorable school milestone captured by Fourza Media' },
];

export const driveWeddings: DriveMediaEntry[] = [
  { id: '13eQf3iaeZtXgTi3WR27X-gxSL_N3xInP', alt: 'Candid wedding celebration portrait by Fourza Media' },
  { id: '1urfGc4OA_7xgTWK6TSpqWxX-MBsVL8ge', alt: 'Traditional wedding ceremony moment in warm light' },
  { id: '1V9hyCCT_uf6i90lJd4xZ4MNvlsxZeSSq', alt: 'Couple portrait captured during wedding festivities' },
  { id: '1jD65HA-pYm1Kn6IdmCmMICJCZh3aWJYF', alt: 'Cinematic wedding frame filled with emotion' },
  { id: '1zdmwFd3-bp2-2fWgL2XmJHeqaUUQwUMm', alt: 'Timeless bridal and wedding detail photography' },
  { id: '1UFheqzhOCM2E1lP7w0-Qt1XWaQkUoEMB', alt: 'Joyful wedding celebration story frame' },
  { id: '1NXOocwlWXrt0lPfVj3qBj3gMPuUKGF4j', alt: 'Intimate wedding moment captured by Fourza Media' },
];

export const driveClientLogos: DriveMediaEntry[] = [
  { id: '1kS6ogwcgk9n5ljgDAU6dsqe-D5AkfjUs', alt: 'RD College Affiliated Partner Logo' },
  { id: '14AOaXjbhzy5wWpFAy-6xdbGQUKyBBPOz', alt: 'Sagar International School Logo' },
  { id: '1QtgAvLJV_5s1swEBmDLi_EHaiLYWDP_X', alt: 'GV Client Brand Logo' },
  { id: '13tQCk-dfFi2jfHpsjijO47FWKD5geLwJ', alt: 'Client Partner Logo' },
  { id: '1uZAFvZpTUac758_96cl62sngkujuadIZ', alt: 'Fourza Media Client Logo 1' },
  { id: '1y-5fb-ZvrKw57lJ6_HIZGCvF8Y_k-hgi', alt: 'Fourza Media Client Logo 2' },
  { id: '1FyWegzXaSbA9UZYvDItqZL62r-YEkP2p', alt: 'Fourza Media Client Logo 3' },
  { id: '1HB5R_kTh4cejtIH9Zu181j8AbT4JsTuo', alt: 'Fourza Media Client Logo 4' },
  { id: '1WFZ55ODyF3ViyZzpnFzDVPEjpmxtFtXZ', alt: 'Fourza Media Client Logo 5' },
  { id: '1UBbD4BBo4WApjcCyQZlpiAS4gC4m07SQ', alt: 'Fourza Media Client Logo 6' },
  { id: '1AQICUxQmvd_hXXdKFmZmckY4RIBF3EVL', alt: 'Fourza Media Client Logo 7' },
  { id: '1Aazj9kMijs0s_i8kALX5KV8hZwaPRThZ', alt: 'Fourza Media Client Logo 8' },
  { id: '1yyQfnXBuvXqBj4_etWuY3DTVC45_wAkE', alt: 'Fourza Media Client Logo 9' },
  { id: '1ALlgeL8PvwFFLUbZarn9-h_Su1VHJ8_A', alt: 'Fourza Media Client Logo 10' },
  { id: '1Z1eS9yAPgtwMEadL8nlCRyGmIpW0FbjA', alt: 'Fourza Media Client Logo 11' },
];
