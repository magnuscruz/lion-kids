import { Child, Checkin, Room } from '../types';

/**
 * Gera comando ZPL (Zebra Programming Language) para etiquetas térmicas 60x40mm (203 DPI).
 */
export function generateZPL(child: Child, room: Room, checkin: Checkin, churchName: string): string {
  const safeName = child.nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
  const safeRoom = room.nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
  const safeChurch = churchName.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
  const hasAllergy = child.alergias.trim().length > 0;
  const safeAllergy = child.alergias.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();

  return [
    '^XA',
    '^PW480',
    '^LL320',
    `^FO20,16^A0N,22,22^FD${safeChurch} - LION KIDS^FS`,
    '^FO20,44^GB440,2,2^FS',
    `^FO20,58^A0N,38,38^FD${safeName.slice(0, 22)}^FS`,
    `^FO20,104^A0N,26,26^FDSALA: ${safeRoom}^FS`,
    hasAllergy
      ? `^FO20,140^GB300,36,36^FS^FO28,148^FR^A0N,24,24^FDALERGIA: ${safeAllergy.slice(0, 20)}^FS`
      : '^FO20,145^A0N,22,22^FDSEM ALERGIAS REGISTRADAS^FS',
    `^FO20,210^A0N,54,54^FDCOD: ${checkin.codigo_seguranca}^FS`,
    `^FO330,130^BQN,2,4^FDQA,LIONKIDS:${checkin.codigo_seguranca}:${checkin.id}^FS`,
    '^XZ',
  ].join('\n');
}

export function calculateAgeInMonths(birthDateStr: string): number {
  const birth = new Date(birthDateStr + 'T00:00:00');
  const now = new Date();
  const months = (now.getFullYear() - birth.getFullYear()) * 12 + (now.getMonth() - birth.getMonth());
  return Math.max(0, months);
}

export function formatAge(birthDateStr: string): string {
  const totalMonths = calculateAgeInMonths(birthDateStr);
  if (totalMonths < 12) {
    return `${totalMonths} ${totalMonths === 1 ? 'mês' : 'meses'}`;
  }
  const years = Math.floor(totalMonths / 12);
  const remMonths = totalMonths % 12;
  if (remMonths === 0) {
    return `${years} ${years === 1 ? 'ano' : 'anos'}`;
  }
  return `${years}a ${remMonths}m`;
}

export function generateSecurityCode(existingCodes: string[]): string {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  for (let attempt = 0; attempt < 100; attempt++) {
    const letter = letters[Math.floor(Math.random() * letters.length)];
    const num = Math.floor(10 + Math.random() * 90);
    const code = `${letter}${num}`;
    if (!existingCodes.includes(code)) return code;
  }
  return `L${Math.floor(100 + Math.random() * 900)}`;
}
