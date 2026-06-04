// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;
contract MissChain {
    struct Challenge { address creator; string title; string description; uint256 prize; uint256 endAt; address winner; bool completed; }
    Challenge[] public challenges;
    mapping(uint256 => address[]) public participants;
    mapping(address => uint256[]) private myCreated;
    event ChallengeCreated(uint256 indexed id, address creator, uint256 prize);
    event Joined(uint256 indexed id, address participant);
    event Completed(uint256 indexed id, address winner, uint256 prize);
    function create(string calldata title, string calldata description, uint256 duration) external payable returns (uint256 id) {
        require(msg.value > 0 && duration > 0, "Invalid");
        id = challenges.length;
        challenges.push(Challenge(msg.sender, title, description, msg.value, block.timestamp + duration, address(0), false));
        myCreated[msg.sender].push(id);
        emit ChallengeCreated(id, msg.sender, msg.value);
    }
    function join(uint256 id) external {
        Challenge storage c = challenges[id];
        require(!c.completed && block.timestamp < c.endAt, "Not open");
        participants[id].push(msg.sender);
        emit Joined(id, msg.sender);
    }
    function complete(uint256 id, address winner) external {
        Challenge storage c = challenges[id];
        require(msg.sender == c.creator && !c.completed, "Invalid");
        c.winner = winner;
        c.completed = true;
        payable(winner).transfer(c.prize);
        emit Completed(id, winner, c.prize);
    }
    function getChallenge(uint256 id) external view returns (address creator, string memory title, string memory description, uint256 prize, uint256 endAt, address winner, bool completed) {
        Challenge storage c = challenges[id];
        return (c.creator, c.title, c.description, c.prize, c.endAt, c.winner, c.completed);
    }
    function totalChallenges() external view returns (uint256) { return challenges.length; }
    function getParticipants(uint256 id) external view returns (address[] memory) { return participants[id]; }
    function getMyCreated() external view returns (uint256[] memory) { return myCreated[msg.sender]; }
}
