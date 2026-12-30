import KeyvSqlite from '@keyv/sqlite';
import {
    ChatInputCommandInteraction,
    GuildMember,
    Message,
    PermissionFlagsBits,
} from 'discord.js';
import Keyv from 'keyv';
import path from 'node:path';
import fs from 'node:fs';

const db_path: string = path.resolve(
    import.meta.dirname,
    '../data/roles.sqlite',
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

// support function for decision
async function is_allowed(
    member: GuildMember,
    guild_id: string,
): Promise<boolean> {
    const allowed_roles: string[] = (await roles.get(guild_id)) ?? [];
    return (
        member.permissions.has(PermissionFlagsBits.Administrator) ||
        member.roles.cache.some((role) => allowed_roles.includes(role.id))
    );
}

// support function for checking the permissions
export default async function check_permissions(
    interaction: ChatInputCommandInteraction | Message,
): Promise<boolean> {
    if (interaction instanceof ChatInputCommandInteraction) {
        if (!interaction.inCachedGuild()) return false;
        return is_allowed(interaction.member, interaction.guild.id);
    }

    const member = interaction.member;
    if (!member) return false;
    return is_allowed(member, member.guild.id);
}
