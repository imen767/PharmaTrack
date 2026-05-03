const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const { DynamoDBDocumentClient } = require("@aws-sdk/lib-dynamodb");

const credentials = {
  accessKeyId:     process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
};
// AWS Academy fournit des credentials temporaires avec session token
if (process.env.AWS_SESSION_TOKEN) {
  credentials.sessionToken = process.env.AWS_SESSION_TOKEN;
}

const client = new DynamoDBClient({
  region:      process.env.AWS_REGION || "us-east-1",
  credentials,
});

module.exports = DynamoDBDocumentClient.from(client);
