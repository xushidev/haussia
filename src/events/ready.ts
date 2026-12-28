// handles the ClientReady event
import { Client, Events } from 'discord.js';

export default {
    name: Events.ClientReady,
    once: true,
    execute(client: Client) {
        // When the client is ready, run this code (only once).
        if (client.user) {
            console.log(`Ready! Logged in as ${client.user.tag}`);
        } else {
            console.log('[ERROR]: not logged in');
        }
    },
};
