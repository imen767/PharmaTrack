const { QueryCommand } = require("@aws-sdk/lib-dynamodb");
const ddb = require("../config/dynamodb");

const SENSORS_TABLE = process.env.DYNAMODB_SENSORS_TABLE;
const GPS_TABLE     = process.env.DYNAMODB_GPS_TABLE;

exports.getSensorHistory = async (req, res) => {
  try {
    const { commandeId } = req.params;
    const { type, limit = 100 } = req.query;

    const params = {
      TableName:                 SENSORS_TABLE,
      KeyConditionExpression:    "commandeId = :cid",
      ExpressionAttributeValues: { ":cid": commandeId },
      ScanIndexForward:          true,
      Limit:                     Number(limit),
    };

    if (type) {
      params.FilterExpression                    = "sensorType = :type";
      params.ExpressionAttributeValues[":type"]  = type;
    }

    const result = await ddb.send(new QueryCommand(params));

    // Normalise vers le format attendu par le frontend (type/value au lieu de sensorType/sensorValue)
    const items = (result.Items || []).map((item) => ({
      commandeId: item.commandeId,
      type:       item.sensorType,
      value:      Number(item.sensorValue),
      createdAt:  new Date(Number(item.ts)).toISOString(),
    }));

    res.json(items);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getGpsHistory = async (req, res) => {
  try {
    const { commandeId } = req.params;

    const result = await ddb.send(new QueryCommand({
      TableName:                 GPS_TABLE,
      KeyConditionExpression:    "commandeId = :cid",
      ExpressionAttributeValues: { ":cid": commandeId },
      ScanIndexForward:          true,
    }));

    res.json(result.Items || []);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
