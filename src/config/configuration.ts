export default () => ({
  port: parseInt(process.env.PORT ?? '3003', 10),
  ollama: {
    baseUrl: process.env.OLLAMA_BASE_URL ?? 'http://localhost:11434',
    model: process.env.OLLAMA_MODEL ?? 'llama3.2',
  },
  mongodb: {
    uri: process.env.MONGODB_URI ?? 'mongodb://localhost:27018/job-platform',
  },
  jobPlatformUrl:
    process.env.JOB_PLATFORM_URL ?? 'http://localhost:3001/api/v1',
  authServiceUrl:
    process.env.AUTH_SERVICE_URL ?? 'http://localhost:3002/api/v1',
});
