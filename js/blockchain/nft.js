import { ethers } from "https://cdn.jsdelivr.net/npm/ethers@6.7.0/+esm";

const CONTRACT_ADDRESS = "YOUR_DEPLOYED_SEPOLIA_CONTRACT";

const ABI = ["function mintStarter(address to) public returns(uint256)"];

export async function mintStarterNFT(wallet) {
  const provider = new ethers.BrowserProvider(window.ethereum);
  const signer = await provider.getSigner();

  const contract = new ethers.Contract(CONTRACT_ADDRESS, ABI, signer);

  const tx = await contract.mintStarter(wallet);
  const receipt = await tx.wait();

  return receipt.logs[0].args[0];
}
