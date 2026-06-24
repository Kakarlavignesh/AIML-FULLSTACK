package com.resumeiq.backend.repository;

import com.resumeiq.backend.model.InterviewMessage;
import com.resumeiq.backend.model.InterviewSession;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface InterviewMessageRepository extends JpaRepository<InterviewMessage, Long> {
    List<InterviewMessage> findBySessionOrderBySentAtAsc(InterviewSession session);
}
