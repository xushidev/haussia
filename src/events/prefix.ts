import { Events, Message } from 'discord.js';
import config from '../../config.json' with { type: 'json' };
import Keyv from 'keyv';
import KeyvSqlite from '@keyv/sqlite';
import path from 'node:path';
import fs from 'node:fs';
import { Command } from '../index.ts';
import check_permissions from '../utils/perms.ts';

// get the prefix from the config
const { globalPrefix }: { globalPrefix: string } = config;

// create the database file and the data folder
const data_path: string = path.resolve(import.meta.dirname, '../data');
try {
    // check if the data directory already exists or not
    fs.accessSync(data_path);
} catch (error) {
    if (error) {
        // if the directory doesn't exist
        // then we create it
        try {
            fs.mkdirSync(data_path, { recursive: true });
        } catch (error) {
            // log the error if it can't create the directory
            console.error('[ERROR]: ', error);
        }
    }
}
const db_path: string = path.resolve(
    import.meta.dirname,
    '../data/prefix.sqlite',
);
try {
    fs.writeFileSync(db_path, '');
} catch (error) {
    // log the error if it can't create the database
    console.error('[ERROR]: ', error);
}

// create the database variable with sqlite
const prefixes = new Keyv({
    store: new KeyvSqlite({ uri: `sqlite://${db_path}` }),
});

export default {
    name: Events.MessageCreate,
    async execute(message: Message) {
        // if the prefix is sent by a bot,
        // then ignore it
        if (message.author.bot) return;

        // if the channel isn't a server
        // ignore the message (for now)
        if (!message.guild) return;

        // if the prefix is sent in a channel
        // that isn't a text channel, then ignore it
        if (!message.channel.isTextBased()) return;

        let prefix: string;
        // first we check if the message sent
        // contains the guild prefix
        const guild_prefix = await prefixes.get(message.guild.id);
        if (message.content.startsWith(guild_prefix)) {
            prefix = guild_prefix;
        } else if (message.content.startsWith(globalPrefix)) {
            prefix = globalPrefix;
            // if we found a match for the prefix
            // then we set up the arguments passed
        } else {
            // else it just isn't a command
            return;
        }

        // split the message content between the command
        // and the rest of the message
        const [command, ...args] = message.content
            .slice(prefix.length)
            .split(' ');
        // get the command's name
        const command_name: string = command.toLowerCase();

        // if the command is prefix,
        // then it is a command to modify or check the prefix
        if (command_name === 'prefix') {
            // only allow to modify prefix if they have the right permission
            if (await check_permissions(message)) {
                // if there are arguments to the command,
                // then we set the new prefix to the database
                if (args.length) {
                    await prefixes.set(message.guild.id, args[0]);
                    return message.reply(
                        `Successfully set the prefix to \`${args[0]}\``,
                    );
                }
            }
            // if there isn't any arguments
            // then we show the current prefix
            return message.reply(
                `Current prefix is \`${(await prefixes.get(message.guild.id)) || globalPrefix}\``,
            );
        }

        // tries to get a command from the bot
        // with the same name
        const bot_command: Command | undefined =
            message.client.commands.get(command_name);
        if (!bot_command) return; // if it doesn't exist, then do nothing.

        // if the command exists, then execute it.
        try {
            await bot_command.execute({ message, args });
        } catch (error) {
            // if it gives error, then we log it
            console.error('[ERROR]: ', error);
            return message.reply({
                content: 'There was an error while executing this command!',
            });
        }
    },
};
