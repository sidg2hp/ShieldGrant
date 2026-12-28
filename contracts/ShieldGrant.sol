// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/utils/cryptography/EIP712.sol";
import "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

contract DemoCredit is ERC20 {
    constructor() ERC20("ShieldGrant Test Credit", "tUSD") {
        require(block.chainid == 97 || block.chainid == 31337);
        _mint(msg.sender, 10000 ether);
    }
}

// One deployment per campaign. No route for donor deposits.
contract ShieldGrant is EIP712 {
    using SafeERC20 for IERC20;
    struct Receipt {
        bytes32 campaign;
        uint256 sourceChain;
        address token;
        address beneficiary;
        uint256 amount;
        bytes32 paymentId;
        uint256 settledAt;
        uint256 expiry;
    }
    bytes32 constant TYPEHASH = keccak256("Receipt(bytes32 campaign,uint256 sourceChain,address token,address beneficiary,uint256 amount,bytes32 paymentId,uint256 settledAt,uint256 expiry)");
    address public immutable sponsor;
    address public immutable signer;
    address public immutable beneficiary;
    address public immutable payout;
    address public immutable sourceToken;
    uint256 public immutable sourceChain;
    IERC20 public immutable credit;
    uint256 public immutable goal;
    uint256 public immutable bonus;
    uint256 public immutable deadline;
    bytes32 public immutable campaign;
    uint256 public opened;
    uint256 public total;
    bool public paid;
    bool public recovered;
    uint256 public constant GRACE = 1 days;
    mapping(bytes32 => bool) public used;
    event Credited(bytes32 indexed id, uint256 amount, uint256 cumulative);
    event Matched(address indexed recipient, uint256 bonus);
    event Funded(uint256 starts);
    event Recovered(uint256 amount);

    constructor(address verifier,address recipient,address testRecipient,address usdt,IERC20 demo,
        uint256 target,uint256 reward,uint256 ends,bytes32 campaignId) EIP712("ShieldGrant","1") {
        require(block.chainid==97 || block.chainid==31337,"test only");
        require(verifier!=address(0) && recipient!=address(0) && testRecipient!=address(0)
            && usdt!=address(0) && address(demo).code.length>0 && target>0 && reward>0
            && ends>block.timestamp && campaignId!=0,"invalid terms");
        sponsor=msg.sender; signer=verifier; beneficiary=recipient; payout=testRecipient;
        // When the source asset is our demo credit, only receipts from this test chain qualify.
        sourceChain=usdt==address(demo) ? block.chainid : 56;
        sourceToken=usdt; credit=demo; goal=target; bonus=reward; deadline=ends; campaign=campaignId;
    }
    function fund() external {
        require(msg.sender==sponsor && opened==0 && block.timestamp<deadline,"closed");
        opened=block.timestamp;
        credit.safeTransferFrom(sponsor,address(this),bonus);
        emit Funded(opened);
    }
    function submit(Receipt calldata r, bytes calldata sig) external {
        require(opened!=0 && block.timestamp<=deadline+GRACE && block.timestamp<=r.expiry,"expired");
        require(r.settledAt>=opened && r.settledAt<=deadline && r.settledAt<=block.timestamp,"time");
        require(r.sourceChain==sourceChain && r.campaign==campaign && r.token==sourceToken &&
            r.beneficiary==beneficiary && r.amount>0 && r.paymentId!=0,"wrong terms");
        require(!used[r.paymentId],"already credited");
        require(ECDSA.recover(_hashTypedDataV4(keccak256(abi.encode(TYPEHASH,r))),sig)==signer,"invalid signer");
        used[r.paymentId]=true;
        total+=r.amount;
        emit Credited(r.paymentId,r.amount,total);
        if(!paid && total>=goal){
            paid=true;
            credit.safeTransfer(payout,bonus);
            emit Matched(payout,bonus);
        }
    }
    function recover() external {
        require(msg.sender==sponsor && opened!=0 && !paid && !recovered && block.timestamp>deadline+GRACE,"locked");
        recovered=true;
        credit.safeTransfer(sponsor,bonus);
        emit Recovered(bonus);
    }
}

