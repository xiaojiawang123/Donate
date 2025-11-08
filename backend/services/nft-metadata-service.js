const { ethers } = require('hardhat');

class NFTMetadataService {
    constructor(contractAddress, signer) {
        this.contractAddress = contractAddress;
        this.signer = signer;
        this.contract = null;
    }

    async initialize() {
        const Donation = await ethers.getContractFactory('Donation');
        this.contract = Donation.attach(this.contractAddress).connect(this.signer);
    }

    async generateNFTFramework(campaignData) {
        const frameworkMetadata = {
            name: `${campaignData.title} Donation Badge`,
            description: `A donation badge for ${campaignData.title}`,
            image: `data:image/svg+xml;base64,${this.generateFrameworkSVG(campaignData)}`,
            attributes: [
                { trait_type: "Campaign", value: campaignData.title },
                { trait_type: "Type", value: "Framework" }
            ]
        };

        const cid = await this.uploadToIPFS(frameworkMetadata);
        return cid;
    }

    async generateCompleteNFTMetadata(tokenId, donationData) {
        const completeMetadata = {
            name: `${donationData.campaignTitle} Donation Badge #${tokenId}`,
            description: `This NFT represents a donation of ${ethers.formatEther(donationData.amount)} ETH to ${donationData.campaignTitle}`,
            image: `data:image/svg+xml;base64,${this.generateCompleteSVG(donationData)}`,
            attributes: [
                { trait_type: "Donor", value: donationData.donor },
                { trait_type: "Amount", value: `${ethers.formatEther(donationData.amount)} ETH` },
                { trait_type: "Campaign", value: donationData.campaignTitle },
                { trait_type: "Donation Date", value: new Date(donationData.donationTime * 1000).toISOString() },
                { trait_type: "Certificate ID", value: donationData.certificateId.toString() }
            ]
        };

        const cid = await this.uploadToIPFS(completeMetadata);
        return cid;
    }

    async updateNFTMetadata(tokenId, newMetadataCID) {
        if (!this.contract) await this.initialize();
        
        const tx = await this.contract.updateNFTMetadata(tokenId, newMetadataCID);
        await tx.wait();
        console.log(`Updated NFT ${tokenId} metadata to CID: ${newMetadataCID}`);
        return tx;
    }

    async listenAndUpdateMetadata() {
        if (!this.contract) await this.initialize();

        this.contract.on('DonationNFTMinted', async (tokenId, donor, frameworkCID) => {
            console.log(`New NFT minted: Token ID ${tokenId}, Donor: ${donor}`);
            
            try {
                const certificateId = await this.getLatestCertificateId(donor);
                const certificate = await this.contract.getCertificate(certificateId);
                
                const completeMetadataCID = await this.generateCompleteNFTMetadata(tokenId, {
                    donor: certificate.donor,
                    amount: certificate.amount,
                    campaignTitle: certificate.campaignTitle,
                    donationTime: certificate.donationTime,
                    certificateId: certificate.certificateId
                });
                
                await this.updateNFTMetadata(tokenId, completeMetadataCID);
                console.log(`Successfully updated NFT ${tokenId} with complete metadata`);
            } catch (error) {
                console.error(`Failed to update NFT ${tokenId} metadata:`, error);
            }
        });
    }

    async getLatestCertificateId(donor) {
        const certificates = await this.contract.getUserCertificates(donor);
        return certificates[certificates.length - 1];
    }

    generateFrameworkSVG(campaignData) {
        const svg = `<svg width="400" height="400" xmlns="http://www.w3.org/2000/svg">
            <rect width="400" height="400" fill="#f0f0f0"/>
            <text x="200" y="200" text-anchor="middle" font-size="24" fill="#666">${campaignData.title}</text>
            <text x="200" y="230" text-anchor="middle" font-size="16" fill="#999">Donation Badge Framework</text>
        </svg>`;
        return Buffer.from(svg).toString('base64');
    }

    generateCompleteSVG(donationData) {
        const svg = `<svg width="400" height="400" xmlns="http://www.w3.org/2000/svg">
            <rect width="400" height="400" fill="#4CAF50"/>
            <text x="200" y="150" text-anchor="middle" font-size="20" fill="white">Donation Badge</text>
            <text x="200" y="180" text-anchor="middle" font-size="16" fill="white">${ethers.formatEther(donationData.amount)} ETH</text>
            <text x="200" y="210" text-anchor="middle" font-size="14" fill="white">${donationData.campaignTitle}</text>
            <text x="200" y="240" text-anchor="middle" font-size="12" fill="white">${new Date(donationData.donationTime * 1000).toLocaleDateString()}</text>
        </svg>`;
        return Buffer.from(svg).toString('base64');
    }

    async uploadToIPFS(metadata) {
        console.log('Uploading to IPFS:', metadata);
        const mockCID = 'Qm' + Math.random().toString(36).substring(2, 15);
        return mockCID;
    }
}

module.exports = NFTMetadataService;
