// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/// @notice Testnet prototype: a native-token-only vault with bounded delegated payments.
/// @dev No arbitrary contract calls, token approvals or production security audit.
contract AgentVault is ReentrancyGuard {
    address public immutable owner;
    bool public paused;
    struct Policy { uint128 perTx; uint128 daily; uint128 spent; uint64 day; bool active; }
    mapping(address => Policy) public policies;
    mapping(address => mapping(address => bool)) public recipients;
    event AgentConfigured(address indexed agent, uint128 perTx, uint128 daily, bool active);
    event RecipientSet(address indexed agent, address indexed recipient, bool allowed);
    event Executed(address indexed agent, address indexed recipient, uint256 amount);
    event Paused(bool value);
    event Deposit(address indexed sender, uint256 amount);
    event Withdrawal(address indexed recipient, uint256 amount);
    error Unauthorized(); error InvalidPolicy(); error PolicyDenied(); error TransferFailed();
    modifier onlyOwner(){if(msg.sender!=owner) revert Unauthorized(); _;}
    constructor(){owner=msg.sender;}
    receive() external payable {emit Deposit(msg.sender,msg.value);}
    function configureAgent(address agent,uint128 perTx,uint128 daily,bool active) external onlyOwner {
        if(agent==address(0)|| (active&&(perTx==0||daily<perTx))) revert InvalidPolicy();
        Policy storage p=policies[agent]; p.perTx=perTx;p.daily=daily;p.active=active;
        // Retain spending across policy updates and revocation.
        emit AgentConfigured(agent,perTx,daily,active);
    }
    function setRecipient(address agent,address recipient,bool allowed) external onlyOwner {
        if(agent==address(0)||recipient==address(0)) revert InvalidPolicy();
        recipients[agent][recipient]=allowed;emit RecipientSet(agent,recipient,allowed);
    }
    function pause(bool value) external onlyOwner {paused=value;emit Paused(value);}
    function preview(address agent,address recipient,uint256 amount) public view returns(bool,uint8){
        Policy memory p=policies[agent];
        if(paused)return(false,1);if(!p.active)return(false,2);if(!recipients[agent][recipient])return(false,3);
        if(amount==0||amount>p.perTx)return(false,4);
        uint256 spent=p.day==block.timestamp/1 days?p.spent:0;
        if(spent+amount>p.daily)return(false,5);
        if(amount>address(this).balance)return(false,6);
        return(true,0);
    }
    function execute(address payable recipient,uint256 amount) external nonReentrant {
        (bool valid,)=preview(msg.sender,recipient,amount);if(!valid)revert PolicyDenied();
        Policy storage p=policies[msg.sender];uint64 day=uint64(block.timestamp/1 days);
        if(p.day!=day){p.spent=0;p.day=day;}p.spent+=uint128(amount);
        (bool ok,)=recipient.call{value:amount}("");if(!ok)revert TransferFailed();
        emit Executed(msg.sender,recipient,amount);
    }
    function withdraw(address payable recipient,uint256 amount) external onlyOwner nonReentrant {
        if(recipient==address(0))revert InvalidPolicy();
        (bool ok,)=recipient.call{value:amount}("");if(!ok)revert TransferFailed();emit Withdrawal(recipient,amount);
    }
}
