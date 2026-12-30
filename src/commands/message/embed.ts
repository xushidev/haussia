import {
    SlashCommandBuilder,
    MessageFlags,
    ChatInputCommandInteraction,
    Message,
    GuildChannel,
    EmbedBuilder,
    Snowflake,
    Channel,
} from 'discord.js';
import check_permissions from '../../utils/perms.ts';

export default {
    data: new SlashCommandBuilder()
        .setName('embed')
        .setDescription('Sends an embed message to a specific channel')
        .addChannelOption((option) =>
            option
                .setName('channel')
                .setDescription('The channel to send the message into')
                .setRequired(true),
        )
        .addStringOption((option) =>
            option
                .setName('message')
                .setDescription('The message to be sent')
                .setRequired(true),
        ),
    async execute({
        interaction,
        message,
        args,
    }: {
        interaction: ChatInputCommandInteraction;
        message: Message;
        args: string[];
    }) {
        // handles slash commands
        if (interaction) {
            try {
                // don't do anything if the member doesn't have enough permissions
                if (!(await check_permissions(interaction))) return;
                const channel: GuildChannel = interaction.options.getChannel(
                    'channel',
                    true,
                );
                const msg: string = interaction.options.getString(
                    'message',
                    true,
                );
                // if the channel: doesn't exist or the bot can't send messages there
                // or if the message content is empty
                // then just idnore it
                if (!channel.isSendable()) return;

                // sends the embed to the choosen channel
                await channel.send({
                    embeds: [new EmbedBuilder({ description: msg }).toJSON()],
                });

                // if everything goes well, then return a success message
                await interaction.reply({
                    content: 'Embed successfully sent!',
                    flags: MessageFlags.Ephemeral,
                });
            } catch (error) {
                console.error('[ERROR]: ', error);
                await interaction.reply({
                    content: 'Error in running the command',
                    flags: MessageFlags.Ephemeral,
                });
            }
        } else {
            // handles prefix commands
            try {
                if (!(await check_permissions(message))) return;
                // first argument is the channel
                const passed_channel: string | undefined = args.shift();
                if (!passed_channel) return; // additional check to make sure there is an argument

                // get the snowflake of the channel by checking
                const channel_id: Snowflake =
                    passed_channel.slice(0, 2) == '<#'
                        ? passed_channel.slice(2, -1)
                        : passed_channel;
                // get a reference of the channel to send
                const channel: Channel | null =
                    await message.client.channels.fetch(channel_id);
                // joins the original message back together
                const msg: string = args.join(' ');

                // last check that the channel exists and we can send in it
                if (!channel || !channel.isSendable()) return;

                // sends the embed to the choosen channel
                await channel.send({
                    embeds: [new EmbedBuilder({ description: msg }).toJSON()],
                });
            } catch (error) {
                console.error('[ERROR]: ', error);
            }
        }
    },
};
