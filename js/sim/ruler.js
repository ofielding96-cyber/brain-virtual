/** Ruler-drop equation (RP7): a ruler released from rest falls d = ½gt², so t = √(2d/g). Pure, no DOM. */
export const G = 9.81;
export const distanceFromTime = tSec => 0.5 * G * tSec * tSec * 100;          // cm
export const timeFromDistance = dCm => Math.sqrt((2 * dCm / 100) / G);        // s
