const { initiateAuth, handleCallback, refreshToken } = require('./dist/src/handlers/auth-handler');

module.exports = {
  hello: async (event) => {
    return {
      statusCode: 200,
      body: JSON.stringify({ message: 'Hello from Lambda!' }),
    };
  },
  initiateAuth,
  handleCallback,
  refreshToken,
}; 