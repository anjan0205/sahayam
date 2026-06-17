import { Client, Storage } from 'appwrite';
import { getEnv } from '../firebase/firebase';

const client = new Client();

const endpoint = getEnv('VITE_APPWRITE_ENDPOINT');
const projectId = getEnv('VITE_APPWRITE_PROJECT_ID');
export const APPWRITE_BUCKET_ID = getEnv('VITE_APPWRITE_BUCKET_ID');

if (endpoint && projectId) {
  client.setEndpoint(endpoint).setProject(projectId);
} else {
  console.warn('Appwrite configuration is missing. Voice uploads will fail.');
}

export const appwriteStorage = new Storage(client);
