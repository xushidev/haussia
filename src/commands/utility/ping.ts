import { ChatInputCommandInteraction, SlashCommandBuilder } from 'discord.js';

module.exports = {
    data: new SlashCommandBuilder()
        .setName('ping')
        .setDescription('Replies with Pong!'),
    async execute({
        interaction,
        message,
    }: {
        interaction?: ChatInputCommandInteraction;
        message?: ChatInputCommandInteraction;
        args?: string[];
    }) {
        if (interaction) {
            await interaction.reply('Pong!');
        } else if (message) {
            await message.reply('Pong!');
        } else {
            throw new Error(
                `[ERROR]: There was an error while executing "ping"`,
            );
        }
    },
};
