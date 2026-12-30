import {
  ChatInputCommandInteraction,
  Guild,
  Message,
  MessageFlags,
  Role,
  SlashCommandBuilder,
} from 'discord.js';
import type { APIRole } from 'discord.js';
import check_permissions from '../../utils/perms.ts';
import path from 'node:path';
import fs from 'node:fs';
import Keyv from 'keyv';
import KeyvSqlite from '@keyv/sqlite';

const db_path: string = path.resolve(
  import.meta.dirname,
  '../../data/roles.sqlite',
);
try {
  fs.writeFileSync(db_path, '');
} catch (error) {
  // log the error if it can't create the database
  console.error('[ERROR]: ', error);
}
const roles = new Keyv({
  store: new KeyvSqlite({ uri: `sqlite://${db_path}` }),
});

export default {
  data: new SlashCommandBuilder()
    .setName('perms_add')
    .setDescription('Add the roles for who can use the bot')
    .addRoleOption((option) =>
      option
        .setName('role')
        .setDescription('Role to give the permission to')
        .setRequired(true),
    ),
  async execute({
    interaction,
    message,
  }: {
    interaction: ChatInputCommandInteraction;
    message: Message;
  }) {
    if (interaction) {
      // handles slash command
      try {
        // don't do anything if the member doesn't have enough permissions
        if (!(await check_permissions(interaction))) return;
        // if we are not in a server, then ignore the command
        if (!interaction.guild) return;
        const guild = interaction.guild;
        // get the input role
        const role: Role | APIRole = interaction.options.getRole('role', true);

        // first we check if the guild already has an entry inside the database
        // with the guild id as the key
        if (await roles.get(interaction.guild.id)) {
          // get the roles that are already allowed to act
          const present_roles: string[] =
            (await roles.get(interaction.guild.id)) ?? [];
          let reply_msg = 'Roles with permissions:\n';
          present_roles.forEach((role) => {
            // resolve the role
            const resolved_role: Role | null = guild.roles.resolve(role);
            if (resolved_role) {
              // and add it to the reply message (only if it isn't null)
              reply_msg += `${resolved_role.name} (${resolved_role.id})\n`;
            }
          });

          await interaction.reply({
            content: reply_msg,
            flags: MessageFlags.Ephemeral,
          });
        } else {
          // if there isn't an entry in the database, we create it instead
          const new_roles = [role.id];
          await roles.set(interaction.guild.id, new_roles);
          await interaction.reply({
            content: `No roles were added for this server`,
            flags: MessageFlags.Ephemeral,
          });
        }
      } catch (error) {
        console.error('[ERROR]: ', error);
        await interaction.reply({
          content: 'Error in running the command',
          flags: MessageFlags.Ephemeral,
        });
      }
    } else {
      // handles prefix command
      try {
        // don't do anything if the member doesn't have enough permissions
        if (!(await check_permissions(interaction))) return;
        // if we are not in a server, then ignore the command
        if (!message.guild) return;
        // get the guild id and guild
        const guild_id: string = message.guild.id;
        const guild: Guild = message.guild;

        // check if there is an entry for the server or not
        if (await roles.get(guild_id)) {
          // if there is, then we list all of it's content for this server
          const present_roles: string[] = (await roles.get(guild_id)) ?? [];
          let reply_msg: string = 'Roles with permission:\n';
          present_roles.forEach((role) => {
            const resolved_role: Role | null = guild.roles.resolve(role);
            if (resolved_role) {
              reply_msg += `${resolved_role.name} (${resolved_role.id})\n`;
            }
          });
          await message.reply(reply_msg);
        } else {
          // if there isn't, then we comunicate it to the user
          await message.reply('No roles were added for this server.');
        }
        await message.reply('Successfully added new roles to the database');
      } catch (error) {
        console.error('[ERROR]: ', error);
      }
    }
  },
};
