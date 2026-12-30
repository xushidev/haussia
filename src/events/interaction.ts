// handles slash commands (interactions)
import { Events, Interaction, MessageFlags } from 'discord.js';
import { Command } from '../index.ts';

export default {
    name: Events.InteractionCreate,
    async execute(interaction: Interaction) {
        // if it isn't a chat input command, then don't execute
        if (!interaction.isChatInputCommand()) return;

        // get the command from the interaction (it might not exist)
        const command: Command | undefined = interaction.client.commands.get(
            interaction.commandName,
        );

        // If the command doesn't exists, log a warning
        if (!command) {
            console.warn(
                `No command matching ${interaction.commandName} was found.`,
            );
            return;
        }

        // If the command exists, then try and run the execute function in the command
        try {
            // pass the interaction forward
          await command.execute({ interaction });
        } catch (error) {
            // If it gives an error, then log and return the error as message
            console.error(error);
            if (interaction.replied || interaction.deferred) {
                await interaction.followUp({
                    content: 'There was an error while executing this command!',
                    flags: MessageFlags.Ephemeral,
                });
            } else {
                await interaction.reply({
                    content: 'There was an error while executing this command!',
                    flags: MessageFlags.Ephemeral,
                });
            }
        }
    },
};
