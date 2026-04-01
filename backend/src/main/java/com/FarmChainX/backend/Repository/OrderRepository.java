package com.FarmChainX.backend.Repository;

import com.FarmChainX.backend.Model.Order;
import com.FarmChainX.backend.enums.OrderStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface OrderRepository extends JpaRepository<Order, Long> {

    @Query("SELECT o FROM Order o JOIN Listing l ON o.listingId = l.listingId WHERE o.distributorId = :distributorId OR l.distributorId = :distributorId")
    List<Order> findByDistributorId(@Param("distributorId") String distributorId);

    List<Order> findByConsumerIdOrderByCreatedAtDesc(String consumerId);
    
    @org.springframework.data.jpa.repository.Query("SELECT SUM(o.totalAmount) FROM Order o")
    Double getTotalVolume();

    @Query("SELECT o FROM Order o JOIN Listing l ON o.listingId = l.listingId WHERE l.farmerId = :farmerId")
    List<Order> findByFarmerId(@Param("farmerId") String farmerId);

    @Query("SELECT COUNT(o) > 0 FROM Order o " +
           "WHERE o.consumerId = :consumerId " +
           "AND o.listingId = :listingId " +
           "AND o.quantity = :requestedQty " +
           "AND o.createdAt > :since " +
           "AND o.status <> :cancelledStatus")
    boolean existsDuplicateOrder(@Param("consumerId") String consumerId, 
                                 @Param("listingId") Long listingId, 
                                 @Param("requestedQty") Double requestedQty, 
                                 @Param("since") LocalDateTime since,
                                 @Param("cancelledStatus") OrderStatus cancelledStatus);
}
