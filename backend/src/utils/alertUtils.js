function detectAlertType({ temp, light }, seuil) {
  const alerts = [];

  if (temp > seuil.tempHigh) alerts.push("TEMP_HIGH");
  if (temp < seuil.tempLow) alerts.push("TEMP_LOW");
   if (hum > seuil.humHigh) alerts.push("HUM_HIGH");
  if (hum < seuil.humLow) alerts.push("HUM_LOW");


  if (light > seuil.lightHigh) alerts.push("LIGHT_HIGH");
  if (light < seuil.lightLow) alerts.push("LIGHT_LOW");

  return alerts;
}

module.exports = { detectAlertType };