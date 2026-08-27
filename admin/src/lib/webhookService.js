import axios from 'axios';

const WEBHOOK_BASE_URL = import.meta.env.VITE_WEBHOOK_BASE_URL;

const webhookService = axios.create({ baseURL: WEBHOOK_BASE_URL });

export default webhookService;
