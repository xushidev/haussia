import {
  ChatInputCommandInteraction,
  Client,
  Message,
  MessageFlags,
  SlashCommandBuilder,
} from 'discord.js';
import type { Channel } from 'discord.js';
import check_permissions from '../../utils/perms.ts';

export default {
  data: new SlashCommandBuilder()
    .setName('delete')
    .setDescription('Deletes a certain message sent by the bot')
    .addStringOption((option) =>
      option
        .setName('message-link')
        .setDescription('The link to the message to be deleted')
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
        // get the client, the message we want to edit and the new message
        const client: Client = interaction.client;
        const message_link: string = interaction.options.getString(
          'message-link',
          true,
        );
        // extract the channel_id and message_id from the link
        const [channel_id, message_id] = message_link
          .replace('https://discord.com/channels/', '')
          .split('/')
          .slice(1); // we don't need the guild id

        // get the channel by the id
        const channel: Channel | null = await client.channels.fetch(channel_id);

        // filter the channel, if it doesn't exist or we can't send in it,
        // then we don't do anything
        if (!channel || !channel.isSendable()) return;

        // edit the message
        await channel.messages
          .fetch(message_id)
          .then((message) => message.delete());

        // If everything goes well, return a success message
        await interaction.reply({
          content: 'Message deleted!',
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
        // first argument is the message link
        const message_link: string | undefined = args.shift();

        // get the client
        const client: Client = message.client;

        if (!message_link) return; // additional check to make sure there is an argument

        // extract the channel_id and message_id from the link
        const [channel_id, message_id] = message_link
          .replace('https://discord.com/channels/', '')
          .split('/')
          .slice(1); // we don't need the guild id
        // get the channel by the id
        const channel: Channel | null = await client.channels.fetch(channel_id);

        // filter the channel, if it doesn't exist or we can't send in it,
        // then we don't do anything
        if (!channel || !channel.isSendable()) return;

        // edit the message
        await channel.messages
          .fetch(message_id)
          .then((message) => message.delete());
      } catch (error) {
        console.error('[ERROR]: ', error);
      }
    }
  },
};
