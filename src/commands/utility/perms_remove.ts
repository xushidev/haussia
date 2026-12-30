import {
  ChatInputCommandInteraction,
  Collection,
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
    args,
  }: {
    interaction: ChatInputCommandInteraction;
    message: Message;
    args: string[];
  }) {
    if (interaction) {
      // handles slash command
      try {
        // don't do anything if the member doesn't have enough permissions
        if (!(await check_permissions(interaction))) return;
        // if we are not in a server, then ignore the command
        if (!interaction.guild) return;
        // get the input role
        const role: Role | APIRole = interaction.options.getRole('role', true);

        // first we check if the guild already has an entry inside the database
        // with the guild id as the key
        if (await roles.get(interaction.guild.id)) {
          // get the roles that are already allowed to act
          const present_roles: string[] =
            (await roles.get(interaction.guild.id)) ?? [];
          if (present_roles.includes(role.id)) {
            // if the role is already present,
            // we remove the role and overwrite the list
            const new_roles = present_roles.filter((present_role) => {
              return !(role.id === present_role);
            });
            await roles.set(interaction.guild.id, new_roles);
            await interaction.reply({
              content: `Removed ${role.name} (${role.id}) from the database`,
              flags: MessageFlags.Ephemeral,
            });
          } else {
            // else the role isn't in the database
            await interaction.reply({
              content: `The role ${role.name} (${role.id}) isn't in the database`,
              flags: MessageFlags.Ephemeral,
            });
          }
        } else {
          // if there isn't an entry in the database,
          // we tell the user
          await interaction.reply({
            content: `No roles for this server`,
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
        // get the guild id and initialize a list of existing roles
        const guild_id: string = message.guild.id;
        const existing_roles: string[] = [];

        // get all the roles in the server,
        // so we can filter it out later on
        const all_roles: Collection<string, Role> =
          await message.guild.roles.fetch();
        all_roles.each((role: Role) => {
          existing_roles.push(role.id);
        });

        // filter the roles they passed to us as argument
        args = args.filter((role: string) => {
          return existing_roles.includes(role);
        });

        // TODO: move the check for if there is an entry outside the database
        // TODO: can optimise the new roles to write only once alongside the present roles
        // for each role the user passed to us (that exists)
        args.forEach(async (role: string) => {
          // we check if there is an entry in the database
          if (await roles.get(guild_id)) {
            // if there is an entry,
            // then get the roles inside the database
            const present_roles: string[] = (await roles.get(guild_id)) ?? [];
            if (present_roles.includes(role)) {
              // if the role is present inside the database
              // then we remove it

              const new_roles = present_roles.filter((present_role) => {
                return !(role === present_role);
              });
              await roles.set(guild_id, new_roles);
            }
          } else {
            // if there isn't an entry in the database,
            // we tell the user
            await message.reply(`No roles for this server`);
          }
        });

        await message.reply('Successfully added new roles to the database');
      } catch (error) {
        console.error('[ERROR]: ', error);
      }
    }
  },
};
