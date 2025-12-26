import { supabase } from "./supabaseClient.js";
import { mintStarterNFT } from "./blockchain/nft.js";

export async function mintStarter(pokemon) {
  const wallet = localStorage.getItem("wallet");

  const { data: user } = await supabase
    .from("users")
    .select("starter_minted")
    .eq("wallet_address", wallet)
    .single();

  if (user.starter_minted) return;

  const tokenId = await mintStarterNFT(wallet);

  await supabase.from("pokemons").insert({
    owner_wallet: wallet,
    token_id: tokenId,
    pokemon_name: pokemon.name,
    element: pokemon.element,
    hp: pokemon.hp,
    attack: pokemon.attack,
    defense: pokemon.defense,
    speed: pokemon.speed,
    rarity: "starter",
    is_starter: true,
  });

  await supabase
    .from("users")
    .update({ starter_minted: true })
    .eq("wallet_address", wallet);
}
