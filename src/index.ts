import fs from 'node:fs';
import path from 'node:path';
import {
    ChatInputCommandInteraction,
    Client,
    ClientEvents,
    Collection,
    GatewayIntentBits,
    Message,
    SlashCommandBuilder,
} from 'discord.js';
import config from '../config.json' with { type: 'json' };

// client and it's permissions
const client: Client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers,
    ],
});

// declare a global type for commands called Command
export interface Command {
    data: SlashCommandBuilder;
    execute: ({
        interaction,
        message,
        args,
    }: {
        interaction?: ChatInputCommandInteraction;
        message?: Message;
        args?: string[];
    }) => Promise<void>;
}

// collection of commands, stored in the client (since we will need it later)
// this way we can pull it out of the interactions later
declare module 'discord.js' {
    interface Client {
        commands: Collection<string, Command>;
    }
}
client.commands = new Collection<string, Command>();

// get the token from the config
const { token }: { token: string } = config;

// folders with commands
const command_folder_path: string = path.join(import.meta.dirname, 'commands');
const command_folders: string[] = fs.readdirSync(command_folder_path);

// read the files in the command folder
for (const folder of command_folders) {
    // get the path of each command
    const command_path: string = path.join(command_folder_path, folder);
    const command_files: string[] = fs
        .readdirSync(command_path)
        .filter((file: string) => file.endsWith('.ts'));
    // go through the command files in the folder
    for (const file of command_files) {
        const file_path: string = path.join(command_path, file);
        import(file_path).then(({ default: command }) => {
            if ('data' in command && 'execute' in command) {
                // add the command to the collection
                client.commands.set(command.data.name, command);
            } else {
                console.log(
                    `[WARNING]: The command at ${file_path} is missing a required "data" or "execute" property`,
                );
            }
        });
    }
}

// detect events from the events folder
const event_folder_path: string = path.join(import.meta.dirname, 'events');
const events_files: string[] = fs
    .readdirSync(event_folder_path)
    .filter((file: string) => file.endsWith('.ts'));

for (const file of events_files) {
    const file_path: string = path.join(event_folder_path, file);
    import(file_path).then(({ default: event }) => {
        if (event.once) {
            client.once(event.name, (...args: ClientEvents[]) =>
                event.execute(...args),
            );
        } else {
            client.on(event.name, (...args: ClientEvents[]) =>
                event.execute(...args),
            );
        }
    });
}

// Log into discord with the bot token
client.login(token);
